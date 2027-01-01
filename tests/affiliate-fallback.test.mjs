import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CATEGORY_FALLBACK_SEARCHES,
  buildAffiliateLink,
  buildFallbackSearchUrl,
  fallbackToAffiliateProduct,
  getContextualAffiliateRecommendations,
  isValidAllowedAmazonUrl,
} from '../src/lib/affiliates.ts'
import { DEFAULT_AFFILIATE_CATALOG } from '../src/lib/affiliateCatalog.ts'
import { analyzeArticleForAffiliates } from '../src/lib/affiliateRelevanceEngine.ts'
import {
  __resetAffiliateImpressionDedupeForTests,
  trackAffiliateImpressionSingle,
} from '../src/lib/analytics.ts'
import { runAffiliateBatchSimulation } from '../scripts/process-affiliates-batch.mjs'

const TAGS = { BR: 'pratiguidebr-20', US: 'pratiguide-20' }
const FALLBACK = { enabled: true, searches: CATEGORY_FALLBACK_SEARCHES }

function baseImpression(overrides) {
  return {
    affiliate_partner: 'amazon',
    affiliate_tag: 'pratiguidebr-20',
    recommendation_id: 'rec-1',
    recommendation_type: 'search',
    product_id: 'rec-1',
    product_category: 'nas_hdd',
    content_id: 'nas-raid',
    content_type: 'tool',
    tool_id: 'nas-raid',
    language: 'pt',
    market: 'BR',
    link_url: 'https://www.amazon.com.br/s?k=nas&tag=pratiguidebr-20',
    placement: 'article-bottom',
    ...overrides,
  }
}

test('Impression: one event per distinct recommendation, deduplicated per recommendation/placement/market', () => {
  __resetAffiliateImpressionDedupeForTests()
  const prev = globalThis.window
  globalThis.window = { dataLayer: [], __pgAnalyticsConsent: true }
  try {
    assert.equal(trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'rec-1', product_id: 'rec-1' })), true)
    assert.equal(trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'rec-2', product_id: 'rec-2' })), true)
    // repeat of rec-1 in same placement/market is suppressed
    assert.equal(trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'rec-1', product_id: 'rec-1' })), false)
    assert.equal(globalThis.window.dataLayer.length, 2)
    const e = globalThis.window.dataLayer[0]
    assert.equal(e.event, 'affiliate_impression')
    assert.equal(e.recommendation_id, 'rec-1')
    assert.equal(e.product_id, 'rec-1')
    assert.equal(e.marketplace, 'BR')
    assert.equal(e.affiliate_provider, 'amazon')
    assert.equal(e.destination_domain, 'www.amazon.com.br')
  } finally {
    globalThis.window = prev
  }
})

test('Impression: CTR pairing — click and impression share the same recommendation_id (unit consistency)', () => {
  __resetAffiliateImpressionDedupeForTests()
  const prev = globalThis.window
  globalThis.window = { dataLayer: [], __pgAnalyticsConsent: true }
  try {
    trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'nas-hdd-cmr', product_id: 'nas-hdd-cmr' }))
    const imp = globalThis.window.dataLayer.find((e) => e.event === 'affiliate_impression')
    assert.ok(imp)
    // recommendation_id is the unit both impression and click use -> CTR is computable per recommendation
    assert.equal(imp.recommendation_id, 'nas-hdd-cmr')
    assert.equal(imp.link_url, baseImpression().link_url)
  } finally {
    globalThis.window = prev
  }
})

test('Impression: no leakage — each event carries its own link_url, never a previous value', () => {
  __resetAffiliateImpressionDedupeForTests()
  const prev = globalThis.window
  globalThis.window = { dataLayer: [], __pgAnalyticsConsent: true }
  try {
    trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'a', product_id: 'a', link_url: 'https://www.amazon.com.br/s?k=A&tag=pratiguidebr-20' }))
    trackAffiliateImpressionSingle(baseImpression({ recommendation_id: 'b', product_id: 'b', link_url: 'https://www.amazon.com.br/s?k=B&tag=pratiguidebr-20' }))
    const [ea, eb] = globalThis.window.dataLayer
    assert.ok(ea.link_url.endsWith('k=A&tag=pratiguidebr-20'))
    assert.ok(eb.link_url.endsWith('k=B&tag=pratiguidebr-20'))
    assert.notEqual(ea.link_url, eb.link_url)
  } finally {
    globalThis.window = prev
  }
})

test('Fallback: every one of the 17 production categories has a localized PT/EN/ES search term', () => {
  const slugs = [
    'reparo-domestico-manutencao-da-casa', 'seguranca-digital-pratica', 'genealogia-historia-da-familia',
    'automacao-residencial-local-sem-nuvem', 'homelab-self-hosting-nas', 'meliponicultura-abelhas-sem-ferrao',
    'energia-em-casa', 'mobilidade-eletrica', 'organizacao-da-vida-adulta', 'pets-pratico', 'ia-pratica',
    'bicicleta-e-ar-livre', 'foto-e-video-com-celular', 'horta-produtiva', 'audio-em-casa-e-vinil',
    'impressao-3d', 'marcenaria',
  ]
  for (const slug of slugs) {
    const fb = CATEGORY_FALLBACK_SEARCHES[slug]
    assert.ok(fb, `missing fallback for ${slug}`)
    for (const loc of ['pt', 'en', 'es']) {
      assert.ok(fb.searchTerm[loc] && fb.searchTerm[loc].trim().length > 0, `empty ${loc} term for ${slug}`)
    }
  }
  assert.equal(Object.keys(CATEGORY_FALLBACK_SEARCHES).length, 17)
})

test('Fallback: synthetic product produces a valid allowlisted, tagged search link in both markets', () => {
  const product = fallbackToAffiliateProduct(CATEGORY_FALLBACK_SEARCHES['genealogia-historia-da-familia'])
  assert.equal(product.recommendationType, 'search')
  assert.equal(product.id, 'fallback-genealogia-historia-da-familia')

  const br = buildAffiliateLink({ product, market: 'BR', tags: TAGS })
  assert.equal(br.valid, true)
  assert.ok(br.url.startsWith('https://www.amazon.com.br/s?'))
  assert.ok(br.url.includes('tag=pratiguidebr-20'))

  const us = buildAffiliateLink({ product, market: 'US', tags: TAGS })
  assert.equal(us.valid, true)
  assert.ok(us.url.startsWith('https://www.amazon.com/s?'))
  assert.ok(us.url.includes('tag=pratiguide-20'))
})

test('Fallback: search URLs are on the allowlist and never leak the wrong market tag', () => {
  assert.equal(isValidAllowedAmazonUrl(buildFallbackSearchUrl('teste', 'BR'), 'BR'), true)
  assert.equal(isValidAllowedAmazonUrl(buildFallbackSearchUrl('test', 'US'), 'US'), true)
  // BR search URL must not validate as a US link
  assert.equal(isValidAllowedAmazonUrl(buildFallbackSearchUrl('teste', 'BR'), 'US'), false)
})

test('Fallback OFF (default): informational genealogy article stays non-commercial (Scenario 17 preserved)', () => {
  const analysis = analyzeArticleForAffiliates({
    article: {
      id: 'g1', slug: 'entreviste-seus-avos',
      title: 'Entreviste seus avós: 20 perguntas para preservar a história da família',
      categorySlug: 'genealogia-historia-da-familia', locale: 'pt',
    },
    catalog: DEFAULT_AFFILIATE_CATALOG,
  })
  assert.equal(analysis.autoPublished.length, 0)
  assert.equal(analysis.hasCommercialOpportunity, false)
})

test('Fallback ON: same informational article now gets exactly one contextual search recommendation', () => {
  const analysis = analyzeArticleForAffiliates({
    article: {
      id: 'g1', slug: 'entreviste-seus-avos',
      title: 'Entreviste seus avós: 20 perguntas para preservar a história da família',
      categorySlug: 'genealogia-historia-da-familia', locale: 'pt',
    },
    catalog: DEFAULT_AFFILIATE_CATALOG,
    fallback: FALLBACK,
  })
  assert.equal(analysis.autoPublished.length, 1)
  assert.equal(analysis.hasCommercialOpportunity, true)
  const rec = analysis.autoPublished[0]
  assert.equal(rec.productId, 'fallback-genealogia-historia-da-familia')
  assert.equal(rec.recommendationType, 'search')
  assert.ok(rec.matchedSignals.includes('category_fallback:genealogia-historia-da-familia'))
})

test('Fallback ON: relevance score is honest (never >= 85) and varies by category commercial strength', () => {
  const gen = analyzeArticleForAffiliates({
    article: { id: 'g', slug: 'g', title: 'História da família', categorySlug: 'genealogia-historia-da-familia', locale: 'pt' },
    catalog: DEFAULT_AFFILIATE_CATALOG, fallback: FALLBACK,
  }).autoPublished[0]
  const audio = analyzeArticleForAffiliates({
    article: { id: 'a', slug: 'a', title: 'Vinil em casa', categorySlug: 'audio-em-casa-e-vinil', locale: 'pt' },
    catalog: DEFAULT_AFFILIATE_CATALOG, fallback: FALLBACK,
  }).autoPublished[0]
  // Low-commercial genealogy (60) must score below a normal category (68)
  assert.ok(gen.score < audio.score)
  // A fallback never fakes a high-confidence score
  assert.ok(gen.score < 85 && audio.score < 85)
})

test('Fallback ON: does not override a real specific match (technical article keeps its real recommendations)', () => {
  const analysis = analyzeArticleForAffiliates({
    article: {
      id: 'n1', slug: 'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar',
      title: 'NAS caseiro: como escolher discos CMR e gabinete de 4 baias para RAID 5',
      categorySlug: 'homelab-self-hosting-nas', locale: 'pt',
    },
    catalog: DEFAULT_AFFILIATE_CATALOG, fallback: FALLBACK,
  })
  // Real catalog matches exist, so no synthetic fallback id should be present
  assert.ok(analysis.autoPublished.length >= 1)
  assert.ok(!analysis.autoPublished.some((m) => m.productId.startsWith('fallback-')))
})

test('Fallback render: synthetic product resolves into a renderable recommendation by category', () => {
  const fbProduct = fallbackToAffiliateProduct(CATEGORY_FALLBACK_SEARCHES['genealogia-historia-da-familia'])
  const recs = getContextualAffiliateRecommendations({
    products: [fbProduct],
    market: 'BR',
    locale: 'pt',
    tags: TAGS,
    context: { categorySlug: 'genealogia-historia-da-familia' },
    maxItems: 3,
  })
  assert.equal(recs.length, 1)
  assert.equal(recs[0].product.id, 'fallback-genealogia-historia-da-familia')
  assert.ok(recs[0].link.url.startsWith('https://www.amazon.com.br/s?'))
  assert.ok(recs[0].link.url.includes('tag=pratiguidebr-20'))
})

test('Fallback ON in batch: full-corpus sample reaches ~100% coverage with zero duplicates', () => {
  const sim = runAffiliateBatchSimulation({ sample: 15, enableFallback: true })
  assert.equal(sim.articlesAnalyzed, 15)
  // With fallback, nothing is left without a commercial opportunity
  assert.equal(sim.articlesWithoutCommercialOpportunity, 0)
  assert.equal(sim.duplicatesPrevented, 0)
})

test('Fallback default path in batch stays unchanged (Scenario 19 contract intact)', () => {
  const sim = runAffiliateBatchSimulation({ sample: 15 })
  assert.ok(sim.articlesWithoutCommercialOpportunity >= 2)
  assert.equal(sim.duplicatesPrevented, 0)
})
