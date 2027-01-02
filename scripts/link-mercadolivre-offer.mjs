#!/usr/bin/env node
// Run from repo root with production environment loaded: node --env-file=.env scripts/link-mercadolivre-offer.mjs
// Dry-run by default; --apply writes only one validated, explicitly selected content relation.
import { getPayload } from 'payload'
import { loadAffiliateCatalog } from '../src/lib/affiliateCatalog.ts'
import { analyzeArticleForAffiliates } from '../src/lib/affiliateRelevanceEngine.ts'
import { buildAffiliateLink } from '../src/lib/affiliates.ts'

const articleSlug = 'casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas'
const productId = 'ml-product-tplink-ex1500'
const apply = process.argv.includes('--apply')

async function main() {
  const { default: config } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config })
  const active = await payload.find({
    collection: 'affiliate-products',
    where: { and: [{ internalId: { equals: productId } }, { provider: { equals: 'mercadolivre' } }, { active: { equals: true } }] },
    limit: 2, depth: 0,
  })
  if (active.docs.length !== 1) throw new Error('Expected one active ML product in CMS')
  const catalog = await loadAffiliateCatalog(payload)
  const offer = catalog.find(p => p.id === productId && p.provider === 'mercadolivre')
  if (!offer || !buildAffiliateLink({ product: offer, market: 'BR', tags: {} }).valid) {
    throw new Error('Official Mercado Livre link is not eligible')
  }
  const result = await payload.find({
    collection: 'articles', locale: 'pt', draft: false, depth: 1, limit: 2,
    where: { and: [{ slug: { equals: articleSlug } }, { _status: { equals: 'published' } }] },
  })
  if (result.docs.length !== 1) throw new Error('Expected one published target article')
  const article = result.docs[0]
  const editorialText = [article.title, article.excerpt].filter(Boolean).join(' ')
  if (!/roteador|router|wi.fi|rede de visitas/i.test(editorialText)) throw new Error('Article is not a verified networking match')
  const categorySlug = typeof article.category === 'object' && article.category ? article.category.slug : undefined
  const assessment = analyzeArticleForAffiliates({
    article: { id: String(article.id), slug: articleSlug, title: String(article.title), excerpt: String(article.excerpt ?? ''), categorySlug, locale: 'pt' },
    catalog: [{ ...offer, relatedArticleSlugs: [...new Set([...(offer.relatedArticleSlugs ?? []), articleSlug])] }],
  })
  const match = [...assessment.autoPublished, ...assessment.pendingReview].find(m => m.productId === productId)
  if (!match || match.score < 70) throw new Error('Relevance below review threshold; no changes')
  const relationKey = `article:${article.id}:${productId}`
  const existing = await payload.find({ collection: 'content-affiliate-relations', where: { relationKey: { equals: relationKey } }, limit: 1, depth: 0 })
  const prev = existing.docs[0]
  if (prev?.status === 'disabled') throw new Error('Existing explicit disable decision respected')
  const data = {
    relationKey, contentType: 'article', contentId: String(article.id), contentSlug: articleSlug,
    productInternalId: productId, recommendationType: 'product', relevanceScore: match.score,
    status: 'manual_approved', placement: 'post-content',
    batchId: 'mercadolivre-reviewed-link-20270101', matchedSignals: [...match.matchedSignals, 'explicit_editorial_selection'],
  }
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry_run', existingStatus: prev?.status ?? null, ...data }, null, 2))
  if (apply && !['manual_approved','auto_published'].includes(prev?.status ?? '')) {
    if (prev) await payload.update({ collection: 'content-affiliate-relations', id: prev.id, data })
    else await payload.create({ collection: 'content-affiliate-relations', data })
  }
}
main().then(() => process.exit(0)).catch(err => { console.error(err.message); process.exit(1) })
