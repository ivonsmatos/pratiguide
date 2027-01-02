import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAffiliateLink, getContextualAffiliateRecommendations } from '../src/lib/affiliates.ts'
import { trackAffiliateClick, trackAffiliateImpressionSingle } from '../src/lib/analytics.ts'

const articleSlug = 'casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas'
const offer = {
  id: 'ml-product-tplink-ex1500', provider: 'mercadolivre',
  recommendationType: 'product', category: 'networking',
  name: { pt: 'Roteador', en: 'Router', es: 'Router' },
  description: { pt: '', en: '', es: '' },
  technicalJustification: { pt: '', en: '', es: '' },
  markets: ['BR'], officialUrls: { BR: 'https://meli.la/1btMqNH' },
  linkSource: 'official_catalog', validationStatus: 'validated',
  active: true, availabilityConfirmed: true, priority: 20,
  relatedArticleSlugs: [articleSlug],
}
test('BR link preserves exact official URL and correct provider; no affiliate URL fabrication', () => {
  const link = buildAffiliateLink({product: offer, market: 'BR', tags: {}})
  assert.equal(link.valid, true)
  assert.equal(link.partner, 'mercadolivre')
  assert.equal(link.url, offer.officialUrls.BR)
  assert.equal(buildAffiliateLink({product: offer, market: 'US', tags: {}}).valid, false)
  assert.equal(buildAffiliateLink({product: {...offer, officialUrls: {BR: 'https://evil.example/'}}, market:'BR',tags:{}}).valid,false)
})
test('explicit article offer beats general category candidate and has localized CTA', () => {
  const other = {...offer,id:'other',priority:1,relatedArticleSlugs:[],relatedCategories:['security']}
  for (const locale of ['pt','en','es']) {
    const [rec] = getContextualAffiliateRecommendations({products:[other,offer],market:'BR',locale,tags:{},context:{articleSlug,categorySlug:'security'},maxItems:1})
    assert.equal(rec.product.id,offer.id)
    assert.equal(rec.offerId,'mercadolivre:ml-product-tplink-ex1500:BR')
    assert.match(rec.ctaLabel,/Mercado Livre/)
  }
})
test('real analytics helpers send identical provider and offer fields for both event types', () => {
  const oldWindow = globalThis.window
  globalThis.window = {dataLayer:[], __pgAnalyticsConsent:true}
  try {
    const payload = {affiliate_partner:'mercadolivre',affiliate_provider:'mercadolivre',affiliate_tag:'',offer_id:'mercadolivre:ml-product-tplink-ex1500:BR',recommendation_id:offer.id,recommendation_type:'product',product_id:offer.id,product_category:'networking',content_id:articleSlug,content_type:'article',tool_id:'',language:'pt',market:'BR',link_url:offer.officialUrls.BR,placement:'article_contextual'}
    assert.equal(trackAffiliateImpressionSingle(payload),true)
    assert.equal(trackAffiliateClick(payload),true)
    assert.deepEqual(window.dataLayer.map(x=>[x.event,x.affiliate_provider,x.offer_id]), [
      ['affiliate_impression','mercadolivre',payload.offer_id],
      ['affiliate_click','mercadolivre',payload.offer_id],
    ])
  } finally {globalThis.window=oldWindow}
})
test('both CTA variants and impressions share the component event fields', () => {
  const source=readFileSync(new URL('../src/components/AffiliateRecommendations.tsx',import.meta.url),'utf8')
  assert.equal((source.match(/trackAffiliateClick\(eventPayload\(rec\)\)/g)||[]).length,2)
  assert.match(source,/trackAffiliateImpressionSingle\(eventPayload\(rec\)\)/)
  assert.match(source,/offer_id: rec.offerId/)
  assert.match(source,/affiliate_provider: rec.link.partner/)
})

test('admin disabled decision is respected for ALL providers (not only Mercado Livre)', () => {
  const source = readFileSync(new URL('../src/app/(site)/[locale]/[...segments]/page.tsx', import.meta.url), 'utf8')
  // A provider-agnostic disabled guard must exist and precede the ML-specific pending_review guard.
  const disabledGuard = source.indexOf("if (relation.status === 'disabled') return []")
  const mlPendingGuard = source.indexOf("product.provider === 'mercadolivre' && relation.status === 'pending_review'")
  assert.ok(disabledGuard > -1, 'provider-agnostic disabled guard present')
  assert.ok(mlPendingGuard > disabledGuard, 'disabled guard precedes ML pending_review guard')
  // The old ML-only disabled form must be gone.
  assert.ok(!source.includes("=== 'disabled' || relation.status === 'pending_review'"), 'old ML-only disabled guard removed')
})
