import assert from 'node:assert/strict'
import test from 'node:test'
import {
  affiliateProviderRegistry,
  OfficialLinkProviderAdapter,
  AFFILIATE_PROVIDER_CATALOG,
} from '../src/lib/affiliateProviders.ts'

const TAGS = { BR: 'pratiguidebr-20', US: 'pratiguide-20' }

function officialLinkProduct(overrides = {}) {
  return {
    id: 'ali-nas-search',
    recommendationType: 'search',
    name: { pt: 'NAS na AliExpress', en: 'NAS on AliExpress', es: 'NAS en AliExpress' },
    category: 'nas_enclosure',
    description: { pt: '', en: '', es: '' },
    technicalJustification: { pt: '', en: '', es: '' },
    markets: ['BR'],
    officialUrls: { BR: 'https://s.click.aliexpress.com/e/_c3NKfxsY' },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    availabilityConfirmed: true,
    active: true,
    priority: 10,
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  }
}

test('Multiprovider: three providers active (amazon, aliexpress, mercadolivre)', () => {
  const ids = affiliateProviderRegistry.listActive().map((p) => p.id).sort()
  assert.deepEqual(ids, ['aliexpress', 'amazon', 'mercadolivre'])
})

test('Multiprovider: every adapter declares a capabilities object', () => {
  for (const def of AFFILIATE_PROVIDER_CATALOG) {
    const a = affiliateProviderRegistry.get(def.id)
    assert.ok(a, `missing adapter ${def.id}`)
    assert.equal(typeof a.capabilities.manualLinkImport, 'boolean')
    assert.equal(typeof a.capabilities.officialLinkGeneration, 'boolean')
    assert.equal(typeof a.capabilities.financialReports, 'boolean')
  }
})

test('AliExpress: returns a valid pre-generated official link as-is, without fabricating params', () => {
  const ali = affiliateProviderRegistry.get('aliexpress')
  const res = ali.buildLink({ product: officialLinkProduct(), market: 'BR', tags: TAGS })
  assert.equal(res.valid, true)
  assert.equal(res.url, 'https://s.click.aliexpress.com/e/_c3NKfxsY')
  assert.equal(res.destinationDomain, 's.click.aliexpress.com')
})

test('Mercado Livre: returns the official meli.la product link for BR', () => {
  const ml = affiliateProviderRegistry.get('mercadolivre')
  const product = officialLinkProduct({
    id: 'ml-tplink-ex1500',
    recommendationType: 'product',
    officialUrls: { BR: 'https://meli.la/1btMqNH' },
  })
  const res = ml.buildLink({ product, market: 'BR', tags: TAGS })
  assert.equal(res.valid, true)
  assert.equal(res.url, 'https://meli.la/1btMqNH')
  assert.equal(res.destinationDomain, 'meli.la')
})

test('Official link provider: rejects off-allowlist and non-https destinations (SSRF/open-redirect safe)', () => {
  const ali = new OfficialLinkProviderAdapter(AFFILIATE_PROVIDER_CATALOG.find((p) => p.id === 'aliexpress'))
  assert.equal(ali.validateDestinationUrl('https://evil.example.com/e/_c3'), false)
  assert.equal(ali.validateDestinationUrl('http://s.click.aliexpress.com/e/_c3'), false) // not https
  assert.equal(ali.validateDestinationUrl('https://user:pass@s.click.aliexpress.com/e/_c3'), false) // credentials
  assert.equal(ali.validateDestinationUrl('https://s.click.aliexpress.com/e/_c3NKfxsY'), true)
})

test('Official link provider: market not supported is rejected (AliExpress/ML validated for BR only)', () => {
  const ali = affiliateProviderRegistry.get('aliexpress')
  const res = ali.buildLink({ product: officialLinkProduct({ markets: ['BR'] }), market: 'US', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'market_not_supported')
})

test('Official link provider: non-validated product yields no link', () => {
  const ali = affiliateProviderRegistry.get('aliexpress')
  const res = ali.buildLink({ product: officialLinkProduct({ validationStatus: 'pending_validation' }), market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'not_validated')
})

test('buildAffiliateLink: non-Amazon product returns its official link as-is (no tag fabrication)', async () => {
  const { buildAffiliateLink } = await import('../src/lib/affiliates.ts')
  const aliProduct = officialLinkProduct({ provider: 'aliexpress', officialUrls: { BR: 'https://s.click.aliexpress.com/e/_c3NKfxsY' } })
  const res = buildAffiliateLink({ product: aliProduct, market: 'BR', tags: TAGS })
  assert.equal(res.valid, true)
  assert.equal(res.url, 'https://s.click.aliexpress.com/e/_c3NKfxsY') // unchanged, no ?tag appended
  assert.equal(res.domain, 's.click.aliexpress.com')

  const mlProduct = officialLinkProduct({ provider: 'mercadolivre', officialUrls: { BR: 'https://meli.la/1btMqNH' } })
  const mlRes = buildAffiliateLink({ product: mlProduct, market: 'BR', tags: TAGS })
  assert.equal(mlRes.valid, true)
  assert.equal(mlRes.url, 'https://meli.la/1btMqNH')
})

test('buildAffiliateLink: non-Amazon product with off-allowlist URL is rejected', async () => {
  const { buildAffiliateLink } = await import('../src/lib/affiliates.ts')
  const bad = officialLinkProduct({ provider: 'aliexpress', officialUrls: { BR: 'https://evil.example.com/e/x' } })
  const res = buildAffiliateLink({ product: bad, market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
  assert.equal(res.reason, 'invalid_url')
})

test('buildAffiliateLink: Amazon path unchanged — still appends tag (backward compat)', async () => {
  const { buildAffiliateLink } = await import('../src/lib/affiliates.ts')
  const amazon = officialLinkProduct({ provider: 'amazon', category: 'nas_hdd', officialUrls: { BR: 'https://www.amazon.com.br/s?k=nas' }, markets: ['BR', 'US'] })
  const res = buildAffiliateLink({ product: amazon, market: 'BR', tags: TAGS })
  assert.equal(res.valid, true)
  assert.ok(res.url.includes('tag=pratiguidebr-20'))
})

test('Disabled future provider (shopee) never builds a link', () => {
  const shopee = affiliateProviderRegistry.get('shopee')
  assert.equal(shopee.isActive(), false)
  const res = shopee.buildLink({ product: officialLinkProduct(), market: 'BR', tags: TAGS })
  assert.equal(res.valid, false)
})

test('offer_id: buildOfferId is stable and unique per provider+product+market', async () => {
  const { buildOfferId } = await import('../src/lib/affiliates.ts')
  assert.equal(buildOfferId({ id: 'p1', provider: 'amazon' }, 'BR'), 'amazon:p1:BR')
  assert.equal(buildOfferId({ id: 'p1', provider: 'aliexpress' }, 'BR'), 'aliexpress:p1:BR')
  assert.equal(buildOfferId({ id: 'p1' }, 'US'), 'amazon:p1:US') // default amazon
})

test('grouping: offers with the same productKey become one group with multiple marketplace offers', async () => {
  const { groupRecommendationsByProduct } = await import('../src/lib/affiliates.ts')
  const mk = (provider, id) => ({
    product: { id, provider, productKey: 'gtin:123', recommendationType: 'product', name: { pt: '', en: '', es: '' } },
    link: { valid: true, url: `https://x/${id}`, associateTag: '', market: 'BR', domain: 'x', partner: 'amazon', recommendationType: 'product' },
    title: '', description: '', technicalJustification: '', ctaLabel: '', recommendationType: 'product', offerId: `${provider}:${id}:BR`,
  })
  const groups = groupRecommendationsByProduct([mk('aliexpress', 'a'), mk('amazon', 'b'), mk('mercadolivre', 'c')])
  assert.equal(groups.length, 1)
  assert.equal(groups[0].offers.length, 3)
  // provider order: amazon, mercadolivre, aliexpress
  assert.deepEqual(groups[0].offers.map((o) => o.product.provider), ['amazon', 'mercadolivre', 'aliexpress'])
})

test('grouping: offers without productKey stay as individual single-offer groups (common case)', async () => {
  const { groupRecommendationsByProduct } = await import('../src/lib/affiliates.ts')
  const mk = (id) => ({
    product: { id, provider: 'amazon', recommendationType: 'search', name: { pt: '', en: '', es: '' } },
    link: { valid: true, url: `https://x/${id}`, associateTag: '', market: 'BR', domain: 'x', partner: 'amazon', recommendationType: 'search' },
    title: '', description: '', technicalJustification: '', ctaLabel: '', recommendationType: 'search', offerId: `amazon:${id}:BR`,
  })
  const groups = groupRecommendationsByProduct([mk('a'), mk('b')])
  assert.equal(groups.length, 2)
  assert.ok(groups.every((g) => g.offers.length === 1))
})

test('offer_id: click and impression events include offer_id without leaking between events', async () => {
  const { trackAffiliateClick, __resetAffiliateClickDedupeForTests } = await import('../src/lib/analytics.ts')
  __resetAffiliateClickDedupeForTests()
  const prev = globalThis.window
  globalThis.window = { dataLayer: [], __pgAnalyticsConsent: true }
  try {
    const base = {
      affiliate_partner: 'amazon', affiliate_tag: 'pratiguidebr-20', recommendation_id: 'p1',
      recommendation_type: 'product', product_id: 'p1', product_category: 'networking',
      content_id: 'c', content_type: 'article', tool_id: '', language: 'pt', market: 'BR',
      link_url: 'https://meli.la/1btMqNH', placement: 'article_contextual',
    }
    assert.equal(trackAffiliateClick({ ...base, offer_id: 'mercadolivre:p1:BR', product_key: 'gtin:123' }), true)
    assert.equal(trackAffiliateClick({ ...base, offer_id: 'amazon:p2:BR', product_id: 'p2', link_url: 'https://www.amazon.com.br/dp/X?tag=pratiguidebr-20' }), true)
    assert.equal(globalThis.window.dataLayer.length, 2)
    assert.equal(globalThis.window.dataLayer[0].offer_id, 'mercadolivre:p1:BR')
    assert.equal(globalThis.window.dataLayer[0].product_key, 'gtin:123')
    assert.equal(globalThis.window.dataLayer[1].offer_id, 'amazon:p2:BR')
    assert.equal(globalThis.window.dataLayer[1].product_key, '') // not leaked from event 0
  } finally {
    globalThis.window = prev
  }
})
