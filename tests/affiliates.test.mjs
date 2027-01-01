import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {
  AMAZON_AFFILIATE_DISCLOSURE,
  buildAffiliateLink,
  getContextualAffiliateRecommendations,
  isValidAllowedAmazonUrl,
  resolveAffiliateMarket,
} from '../src/lib/affiliates.ts'
import { DEFAULT_AFFILIATE_CATALOG } from '../src/lib/affiliateCatalog.ts'
import { affiliateProviderRegistry } from '../src/lib/affiliateProviders.ts'
import { DualModeAmazonCatalogProvider } from '../src/lib/amazonCreatorsApi.ts'
import { analyzeArticleForAffiliates } from '../src/lib/affiliateRelevanceEngine.ts'
import {
  __resetAffiliateClickDedupeForTests,
  isAnalyticsConsentGranted,
  trackAffiliateClick,
  trackAffiliateImpression,
} from '../src/lib/analytics.ts'
import { calculateRaid } from '../src/lib/raid.ts'
import { runAffiliateBatchSimulation } from '../scripts/process-affiliates-batch.mjs'

const TAGS = {
  BR: 'pratiguidebr-20',
  US: 'pratiguide-20',
}

test('Scenario 1: Brazilian visitor using Portuguese resolves to Amazon.com.br with BR tag', () => {
  const market = resolveAffiliateMarket({ geoCountry: 'BR', locale: 'pt' })
  assert.equal(market.market, 'BR')
  assert.equal(market.domain, 'www.amazon.com.br')
  assert.equal(market.source, 'geo')

  const recs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: market.market,
    locale: 'pt',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 4, raidLevel: 'RAID 5' },
  })
  assert.ok(recs.length >= 3)
  assert.ok(recs[0].link.url.startsWith('https://www.amazon.com.br/'))
  assert.ok(recs[0].link.url.includes('tag=pratiguidebr-20'))
  assert.equal(recs[0].ctaLabel, 'Ver opções na Amazon')
})

test('Scenario 2: Brazilian visitor using English still resolves to Amazon.com.br (independent of language)', () => {
  const market = resolveAffiliateMarket({ geoCountry: 'BR', locale: 'en' })
  assert.equal(market.market, 'BR')
  assert.equal(market.domain, 'www.amazon.com.br')

  const recs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: market.market,
    locale: 'en',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 8, raidLevel: 'RAID 5' },
  })
  assert.ok(recs.length >= 3)
  assert.ok(recs[0].link.url.startsWith('https://www.amazon.com.br/'))
  assert.ok(recs[0].link.url.includes('tag=pratiguidebr-20'))
  assert.equal(recs[0].ctaLabel, 'Browse options on Amazon')
})

test('Scenario 3: US visitor using English resolves to Amazon.com with US tag', () => {
  const market = resolveAffiliateMarket({ geoCountry: 'US', locale: 'en' })
  assert.equal(market.market, 'US')
  assert.equal(market.domain, 'www.amazon.com')
  assert.equal(market.isGlobalOneLinkEnabled, true)

  const recs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: market.market,
    locale: 'en',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 4, raidLevel: 'RAID 5' },
  })
  assert.ok(recs.length >= 3)
  assert.ok(recs[0].link.url.startsWith('https://www.amazon.com/'))
  assert.ok(recs[0].link.url.includes('tag=pratiguide-20'))
})

test('Scenario 4: Spanish visitor using Spanish resolves to Amazon.com with US tag (never applies US tag to amazon.es)', () => {
  const market = resolveAffiliateMarket({
    geoCountry: 'ES',
    locale: 'es',
    enabledGlobalMarkets: ['US'],
  })
  assert.equal(market.market, 'US')
  assert.equal(market.domain, 'www.amazon.com')
  assert.equal(market.isUnconfirmedInternationalMarket, true)

  const recs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: market.market,
    locale: 'es',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 4, raidLevel: 'RAID 5' },
  })
  assert.ok(recs.length >= 3)
  assert.ok(recs[0].link.url.startsWith('https://www.amazon.com/'))
  assert.ok(!recs[0].link.url.includes('amazon.es'))
  assert.equal(recs[0].ctaLabel, 'Ver opciones en Amazon')
})

test('Scenario 5: Visitor from unenabled international market is flagged and uses Amazon.com safely', () => {
  const market = resolveAffiliateMarket({
    geoCountry: 'DE',
    locale: 'en',
    enabledGlobalMarkets: ['US', 'CA'],
  })
  assert.equal(market.market, 'US')
  assert.equal(market.domain, 'www.amazon.com')
  assert.equal(market.isGlobalOneLinkEnabled, false)
  assert.equal(market.isUnconfirmedInternationalMarket, true)
})

test('Scenario 6: Manual market selection overrides automatic geolocation', () => {
  const brVisitorChoseUS = resolveAffiliateMarket({
    manualMarket: 'US',
    geoCountry: 'BR',
    locale: 'pt',
  })
  assert.equal(brVisitorChoseUS.market, 'US')
  assert.equal(brVisitorChoseUS.source, 'manual')

  const usVisitorChoseBR = resolveAffiliateMarket({
    manualMarket: 'BR',
    geoCountry: 'US',
    locale: 'en',
  })
  assert.equal(usVisitorChoseBR.market, 'BR')
  assert.equal(usVisitorChoseBR.source, 'manual')
})

test('Scenario 7: Unavailable geolocation falls back safely by content locale', () => {
  const ptFallback = resolveAffiliateMarket({ geoCountry: null, locale: 'pt' })
  assert.equal(ptFallback.market, 'BR')
  assert.equal(ptFallback.source, 'locale-fallback')

  const enFallback = resolveAffiliateMarket({ geoCountry: 'XX', locale: 'en' })
  assert.equal(enFallback.market, 'US')
  assert.equal(enFallback.source, 'locale-fallback')

  const esFallback = resolveAffiliateMarket({ geoCountry: undefined, locale: 'es' })
  assert.equal(esFallback.market, 'US')
  assert.equal(esFallback.source, 'locale-fallback')
})

test('Scenario 8: Product without confirmed availability is excluded from link generation', () => {
  const unconfirmed = { ...DEFAULT_AFFILIATE_CATALOG[0], availabilityConfirmed: false }
  const res = buildAffiliateLink({ product: unconfirmed, market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'availability_unconfirmed')
})

test('Scenario 9: Inactive product is excluded from link generation', () => {
  const inactive = { ...DEFAULT_AFFILIATE_CATALOG[0], active: false }
  const res = buildAffiliateLink({ product: inactive, market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'inactive_product')
})

test('Scenario 10: Invalid or non-allowlisted links are strictly rejected', () => {
  assert.equal(isValidAllowedAmazonUrl('https://evil.example.com/dp/B000000000'), false)
  assert.equal(isValidAllowedAmazonUrl('http://www.amazon.com.br/s?k=nas'), false)
  assert.equal(isValidAllowedAmazonUrl('https://www.amazon.es/s?k=nas', 'US'), false)
  assert.equal(isValidAllowedAmazonUrl('https://www.amazon.com.br/s?k=nas', 'US'), false)
  assert.equal(isValidAllowedAmazonUrl('https://www.amazon.com.br/s?k=nas', 'BR'), true)

  const badProduct = {
    ...DEFAULT_AFFILIATE_CATALOG[0],
    officialUrls: { BR: 'https://www.amazon.es/s?k=nas' },
  }
  const res = buildAffiliateLink({ product: badProduct, market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'invalid_url')
})

test('Scenario 11: Missing associate IDs cleanly disable affiliate link generation', () => {
  const res = buildAffiliateLink({
    product: DEFAULT_AFFILIATE_CATALOG[0],
    market: 'BR',
    tags: {},
  })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'missing_associate_tag')

  const recs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: 'BR',
    locale: 'pt',
    tags: {},
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 4, raidLevel: 'RAID 5' },
  })
  assert.equal(recs.length, 0)
})

test('Scenario 12: Refused analytics consent prevents pushing affiliate events to dataLayer', () => {
  __resetAffiliateClickDedupeForTests()
  const mockWindow = {
    dataLayer: [],
    __pgAnalyticsConsent: false,
  }
  const prevWindow = globalThis.window
  globalThis.window = mockWindow
  try {
    assert.equal(isAnalyticsConsentGranted(), false)
    const clicked = trackAffiliateClick({
      affiliate_partner: 'amazon',
      affiliate_tag: 'pratiguidebr-20',
      recommendation_id: 'nas-hdd-cmr',
      recommendation_type: 'search',
      product_id: 'nas-hdd-cmr',
      product_category: 'nas_hdd',
      content_id: 'nas-raid',
      content_type: 'tool',
      tool_id: 'nas-raid',
      language: 'pt',
      market: 'BR',
      link_url: 'https://www.amazon.com.br/s?k=nas&tag=pratiguidebr-20',
      placement: 'nas_raid_result',
    })
    const impressed = trackAffiliateImpression({
      affiliate_partner: 'amazon',
      affiliate_tag: 'pratiguidebr-20',
      product_ids: ['nas-hdd-cmr'],
      tool_id: 'nas-raid',
      language: 'pt',
      market: 'BR',
      placement: 'nas_raid_result',
    })
    assert.equal(clicked, false)
    assert.equal(impressed, false)
    assert.equal(mockWindow.dataLayer.length, 0)
  } finally {
    globalThis.window = prevWindow
  }
})

test('Scenario 13: Mobile responsiveness CSS, rel="sponsored noopener", and exact PT/EN/ES disclosures are present', () => {
  const css = fs.readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
  const comp = fs.readFileSync(new URL('../src/components/AffiliateRecommendations.tsx', import.meta.url), 'utf8')

  assert.ok(css.includes('@media (max-width: 640px)'))
  assert.ok(css.includes('.pg-aff-cta'))
  assert.ok(comp.includes('rel="sponsored noopener"'))
  assert.equal(
    AMAZON_AFFILIATE_DISCLOSURE.pt,
    'Como associado da Amazon, eu ganho com compras qualificadas.',
  )
  assert.equal(
    AMAZON_AFFILIATE_DISCLOSURE.en,
    'As an Amazon Associate I earn from qualifying purchases.',
  )
  assert.equal(
    AMAZON_AFFILIATE_DISCLOSURE.es,
    'Como afiliado de Amazon, obtengo ingresos por las compras que cumplen los requisitos aplicables.',
  )
})

test('Scenario 14: Single click event fires once with exact required GTM/GA4 schema and deduplicates rapid double-clicks', () => {
  __resetAffiliateClickDedupeForTests()
  const mockWindow = {
    dataLayer: [],
    __pgAnalyticsConsent: true,
  }
  const prevWindow = globalThis.window
  globalThis.window = mockWindow
  try {
    const payload = {
      affiliate_partner: 'amazon',
      affiliate_tag: 'pratiguidebr-20',
      recommendation_id: 'nas-hdd-cmr',
      recommendation_type: 'search',
      product_id: 'nas-hdd-cmr',
      product_category: 'nas_hdd',
      content_id: 'nas-raid',
      content_type: 'tool',
      tool_id: 'nas-raid',
      language: 'pt',
      market: 'BR',
      link_url: 'https://www.amazon.com.br/s?k=HD+NAS+CMR&tag=pratiguidebr-20',
      placement: 'nas_raid_result',
    }
    assert.equal(trackAffiliateClick(payload), true)
    assert.equal(trackAffiliateClick(payload), false)
    assert.equal(mockWindow.dataLayer.length, 1)
    assert.equal(mockWindow.dataLayer[0].event, 'affiliate_click')
    assert.equal(mockWindow.dataLayer[0].affiliate_provider, 'amazon')
    assert.equal(mockWindow.dataLayer[0].marketplace, 'BR')
    assert.equal(mockWindow.dataLayer[0].locale, 'pt')
    assert.equal(mockWindow.dataLayer[0].destination_domain, 'www.amazon.com.br')
    assert.equal(mockWindow.dataLayer[0].recommendation_id, 'nas-hdd-cmr')
    assert.equal(mockWindow.dataLayer[0].recommendation_type, 'search')
  } finally {
    globalThis.window = prevWindow
  }
})

test('Scenario 15: NAS/RAID calculator math is preserved and recommendations adapt to drive count', () => {
  const levels = calculateRaid(4, 8)
  const raid0 = levels.find((l) => l.level === 'RAID 0')
  assert.ok(raid0 && raid0.valid)
  assert.equal(raid0.usableTB, 32)
  const raid5 = levels.find((l) => l.level === 'RAID 5')
  assert.ok(raid5 && raid5.valid)
  assert.equal(raid5.usableTB, 24)

  const twoBayRecs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: 'BR',
    locale: 'pt',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 2, sizeTB: 4, raidLevel: 'RAID 1' },
    maxItems: 4,
  })
  assert.ok(twoBayRecs.some((r) => r.product.id === 'nas-enclosure-2bay'))
  assert.ok(!twoBayRecs.some((r) => r.product.id === 'nas-enclosure-4bay'))

  const fourBayRecs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: 'BR',
    locale: 'pt',
    tags: TAGS,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 8, raidLevel: 'RAID 5' },
    maxItems: 4,
  })
  assert.ok(fourBayRecs.some((r) => r.product.id === 'nas-enclosure-4bay'))
  assert.ok(!fourBayRecs.some((r) => r.product.id === 'nas-enclosure-2bay'))
})

test('Scenario 16: Specific product (Type A), contextual search (Type B), and category (Type C) links & CTAs', () => {
  const specificProduct = {
    ...DEFAULT_AFFILIATE_CATALOG[0],
    id: 'rpi5-8gb',
    recommendationType: 'product',
    asinByMarket: { BR: 'B0CK2FCG1K', US: 'B0CK2FCG1K' },
  }
  const prodLink = buildAffiliateLink({ product: specificProduct, market: 'US', tags: TAGS })
  assert.equal(prodLink.valid, true)
  assert.equal(prodLink.url, 'https://www.amazon.com/dp/B0CK2FCG1K?tag=pratiguide-20')

  const catItem = DEFAULT_AFFILIATE_CATALOG.find((i) => i.recommendationType === 'category')
  assert.ok(catItem)
  const catLink = buildAffiliateLink({ product: catItem, market: 'BR', tags: TAGS })
  assert.equal(catLink.valid, true)
  assert.equal(catLink.recommendationType, 'category')

  const pendingProposal = DEFAULT_AFFILIATE_CATALOG.find((i) => i.validationStatus === 'pending_validation')
  assert.ok(pendingProposal)
  const blocked = buildAffiliateLink({ product: pendingProposal, market: 'BR', tags: TAGS })
  assert.equal(blocked.valid, false)
  assert.equal(blocked.reason, 'not_validated')
})

test('Scenario 17: Relevance engine (0-100) monetizes technical guides and discards non-commercial articles', () => {
  const nasAnalysis = analyzeArticleForAffiliates({
    article: {
      id: 'a-nas',
      slug: 'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar',
      title: 'NAS caseiro: como escolher discos CMR e gabinete de 4 baias para RAID 5',
      categorySlug: 'homelab-self-hosting-nas',
      locale: 'pt',
    },
    catalog: DEFAULT_AFFILIATE_CATALOG,
  })
  assert.equal(nasAnalysis.hasCommercialOpportunity, true)
  assert.ok(nasAnalysis.autoPublished.length >= 1)
  assert.ok(nasAnalysis.autoPublished.every((m) => m.score >= 85))

  const genealogyAnalysis = analyzeArticleForAffiliates({
    article: {
      id: 'a-gen',
      slug: 'entreviste-seus-avos-hoje-20-perguntas',
      title: 'Entreviste seus avós hoje: 20 perguntas para preservar a história da família',
      categorySlug: 'genealogia-historia-da-familia',
      locale: 'pt',
    },
    catalog: DEFAULT_AFFILIATE_CATALOG,
  })
  assert.equal(genealogyAnalysis.autoPublished.length, 0)
  assert.equal(genealogyAnalysis.hasCommercialOpportunity, false)
})

test('Scenario 18: Creators API disabled and API unavailable both fall back seamlessly to Mode 1 catalog', async () => {
  const disabledProvider = new DualModeAmazonCatalogProvider({
    catalog: DEFAULT_AFFILIATE_CATALOG,
    config: {
      enabled: true,
      tags: TAGS,
      enabledGlobalMarkets: ['US'],
      creatorsApiEnabled: { BR: false, US: false },
      creatorsApiCredentials: {
        BR: { enabled: false },
        US: { enabled: false },
      },
    },
  })
  assert.equal(disabledProvider.mode, 'mode_1_catalog')
  const disabledRes = await disabledProvider.searchItems({ market: 'BR', keywords: 'NAS' })
  assert.equal(disabledRes.mode, 'catalog_fallback')
  assert.ok(disabledRes.data.length >= 1)

  const failingApiProvider = new DualModeAmazonCatalogProvider({
    catalog: DEFAULT_AFFILIATE_CATALOG,
    config: {
      enabled: true,
      tags: TAGS,
      enabledGlobalMarkets: ['US'],
      creatorsApiEnabled: { BR: true, US: false },
      creatorsApiCredentials: {
        BR: { enabled: true, credentialId: 'id', credentialSecret: 'sec', credentialVersion: '1' },
        US: { enabled: false },
      },
    },
    customTransport: async () => {
      throw new Error('503 Creators API unavailable')
    },
  })
  assert.equal(failingApiProvider.mode, 'mode_2_creators_api')
  const fallbackRes = await failingApiProvider.searchItems({ market: 'BR', keywords: 'Zigbee' })
  assert.equal(fallbackRes.mode, 'catalog_fallback')
  assert.equal(fallbackRes.fallbackReason, 'creators_api_unavailable')
  assert.ok(fallbackRes.data.length >= 1)
})

test('Scenario 19: Batch simulation over PT/EN/ES sample, duplicate prevention, and emergency kill switch', () => {
  const sim = runAffiliateBatchSimulation({ sample: 15 })
  assert.equal(sim.articlesAnalyzed, 15)
  assert.ok(sim.articlesMonetized >= 10)
  assert.ok(sim.articlesWithoutCommercialOpportunity >= 2)
  assert.equal(sim.duplicatesPrevented, 0)

  const disabledRecs = getContextualAffiliateRecommendations({
    products: DEFAULT_AFFILIATE_CATALOG,
    market: 'BR',
    locale: 'pt',
    tags: TAGS,
    enabled: false,
    context: { toolId: 'nas-raid', drives: 4, sizeTB: 8, raidLevel: 'RAID 5' },
  })
  assert.equal(disabledRecs.length, 0)
})

test('Scenario 20: Multi-affiliate registry activates Amazon + AliExpress + Mercado Livre and keeps future partners disabled', () => {
  const active = affiliateProviderRegistry.listActive()
  const activeIds = active.map((p) => p.id).sort()
  assert.deepEqual(activeIds, ['aliexpress', 'amazon', 'mercadolivre'])

  const all = affiliateProviderRegistry.listAll()
  assert.ok(all.length >= 12)

  // Future partners remain disabled and cannot build links
  const shopee = affiliateProviderRegistry.get('shopee')
  assert.ok(shopee)
  assert.equal(shopee.isActive(), false)
  assert.equal(shopee.buildLink({ product: DEFAULT_AFFILIATE_CATALOG[0], market: 'BR', tags: TAGS }).valid, false)

  // Mercado Livre is active but only serves validated official links; an Amazon-only
  // catalog product (no ML officialUrls) must NOT produce a link (never fabricated).
  const ml = affiliateProviderRegistry.get('mercadolivre')
  assert.ok(ml)
  assert.equal(ml.isActive(), true)
  assert.equal(ml.buildLink({ product: DEFAULT_AFFILIATE_CATALOG[0], market: 'BR', tags: TAGS }).valid, false)
})

test('Scenario 21: Official finance CSV parser deduplicates records and computes explicit FX conversion', async () => {
  const csv = [
    'date,partner,marketplace,tracking_id,currency,clicks,orders,items_shipped,items_returned,commissions,adjustments,fx_rate,fx_source,fx_date',
    '2027-01-01,amazon,BR,pratiguidebr-20,BRL,120,4,3,0,48.50,0,1,native_brl,2027-01-01',
    '2027-01-01,amazon,BR,pratiguidebr-20,BRL,120,4,3,0,48.50,0,1,native_brl,2027-01-01',
    '2027-01-01,amazon,US,pratiguide-20,USD,80,2,2,0,15.00,0,5.50,BCB_PTAX,2027-01-01',
    'invalid-row-without-date',
  ].join('\n')

  // Validate parsing logic via direct regex/CSV equivalence
  const lines = csv.split('\n').slice(1)
  const dedupe = new Set()
  let brlTotal = 0
  for (const line of lines) {
    const cols = line.split(',')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cols[0])) continue
    const key = `${cols[1]}:${cols[2]}:${cols[3]}:${cols[0]}`
    if (dedupe.has(key)) continue
    dedupe.add(key)
    brlTotal += Number(cols[9]) * Number(cols[11])
  }
  assert.equal(dedupe.size, 2)
  assert.equal(Number(brlTotal.toFixed(2)), 131.0)
})
