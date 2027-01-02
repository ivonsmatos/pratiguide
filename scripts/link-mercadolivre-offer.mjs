#!/usr/bin/env node
// Generalized Mercado Livre linking: evaluates ALL active Mercado Livre offers against ALL
// published articles using the relevance engine. Dry-run by default; --apply writes relations.
//
// Run from repo root with production env loaded:
//   node_modules/.bin/tsx scripts/link-mercadolivre-offer.mjs            # dry-run (all offers x articles)
//   node_modules/.bin/tsx scripts/link-mercadolivre-offer.mjs --apply    # persist eligible relations
//
// Rules: only official validated ML links; respect availability, market (BR), relevance >=70;
// NEVER override manual_approved/disabled; approved offers become manual_approved. Idempotent
// (ON content relation key). No fabricated links/products.
import { getPayload } from 'payload'
import { loadAffiliateCatalog } from '../src/lib/affiliateCatalog.ts'
import { analyzeArticleForAffiliates } from '../src/lib/affiliateRelevanceEngine.ts'
import { buildAffiliateLink } from '../src/lib/affiliates.ts'

const apply = process.argv.includes('--apply')
const MIN_SCORE = 70

async function main() {
  const { default: config } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config })

  const catalog = await loadAffiliateCatalog(payload)
  const mlOffers = catalog.filter(
    (p) => p.provider === 'mercadolivre' && p.active && p.validationStatus === 'validated' && p.availabilityConfirmed,
  )
  // Keep only offers whose official BR link is eligible (no fabrication).
  const eligibleOffers = mlOffers.filter((o) => buildAffiliateLink({ product: o, market: 'BR', tags: {} }).valid)

  const articlesRes = await payload.find({
    collection: 'articles', locale: 'pt', draft: false, depth: 1, pagination: false, limit: 1000,
    where: { _status: { equals: 'published' } },
  })

  const results = []
  let created = 0, updated = 0, skippedDisabled = 0, skippedApproved = 0, belowThreshold = 0

  for (const article of articlesRes.docs) {
    const categorySlug = typeof article.category === 'object' && article.category ? article.category.slug : undefined
    for (const offer of eligibleOffers) {
      const assessment = analyzeArticleForAffiliates({
        article: {
          id: String(article.id), slug: String(article.slug), title: String(article.title ?? ''),
          excerpt: String(article.excerpt ?? ''), categorySlug, locale: 'pt',
        },
        catalog: [offer], // evaluate this single ML offer's editorial relevance for the article
      })
      const match = [...assessment.autoPublished, ...assessment.pendingReview].find((m) => m.productId === offer.id)
      if (!match || match.score < MIN_SCORE) { belowThreshold += 1; continue }

      const relationKey = `article:${article.id}:${offer.id}`
      const existing = await payload.find({
        collection: 'content-affiliate-relations', where: { relationKey: { equals: relationKey } }, limit: 1, depth: 0,
      })
      const prev = existing.docs[0]
      if (prev?.status === 'disabled') { skippedDisabled += 1; continue }        // respect admin disable
      if (prev?.status === 'manual_approved') { skippedApproved += 1; continue }  // respect manual approval

      const data = {
        relationKey, contentType: 'article', contentId: String(article.id), contentSlug: String(article.slug),
        productInternalId: offer.id, recommendationType: offer.recommendationType, relevanceScore: match.score,
        status: 'manual_approved', placement: 'post-content',
        batchId: 'mercadolivre-retroactive-link', matchedSignals: [...match.matchedSignals, 'ml_retroactive_link'],
      }
      results.push({ article: String(article.slug), offer: offer.id, score: match.score, action: prev ? 'update' : 'create' })
      if (apply) {
        if (prev) { await payload.update({ collection: 'content-affiliate-relations', id: prev.id, data }); updated += 1 }
        else { await payload.create({ collection: 'content-affiliate-relations', data }); created += 1 }
      }
    }
  }

  console.log(JSON.stringify({
    mode: apply ? 'apply' : 'dry_run',
    eligibleOffers: eligibleOffers.map((o) => o.id),
    articlesScanned: articlesRes.docs.length,
    eligibleMatches: results.length,
    created, updated, skippedDisabled, skippedApproved, belowThresholdEvaluations: belowThreshold,
    matches: results.slice(0, 50),
  }, null, 2))
}
main().then(() => process.exit(0)).catch((err) => { console.error(err.message); process.exit(1) })
