import assert from 'node:assert/strict'
import test from 'node:test'
import { buildAdHrefWithUtm } from '../src/lib/adCreatives.ts'
import { buildRaidQueryString } from '../src/lib/raid.ts'
import { trackEvent } from '../src/lib/analytics.ts'
import { isArticleAvailable } from '../src/lib/contentAvailability.ts'
import { getContentAlternates } from '../src/lib/contentAlternates.ts'
import { getLocalizedContentPath, isSafeLocalPath } from '../src/lib/localizedPath.ts'

test('Internal banners remove campaign attribution but preserve functional parameters and anchors', () => {
  for (const prefix of ['', 'https://pratiguide.com', 'https://www.pratiguide.com']) {
    const result = new URL(buildAdHrefWithUtm(`${prefix}/en/ferramentas?cat=homelab&utm_source=house&utm_medium=banner#tools`, 'home-top', 'en'), 'https://pratiguide.com')
    assert.equal(result.search, '?cat=homelab')
    assert.equal(result.hash, '#tools')
  }
  const external = new URL(buildAdHrefWithUtm('https://example.com/?utm_source=partner', 'home-top', 'en'))
  assert.equal(external.searchParams.get('utm_source'), 'partner')
  assert.equal(external.searchParams.get('utm_medium'), 'banner')
})

test('RAID URL changes preserve campaign, click IDs, and unrelated parameters in every locale', () => {
  for (const locale of ['pt', 'en', 'es']) {
    const query = new URLSearchParams(buildRaidQueryString(locale, 4, 8, '?utm_source=newsletter&gclid=abc&cat=homelab'))
    assert.equal(query.get('utm_source'), 'newsletter')
    assert.equal(query.get('gclid'), 'abc')
    assert.equal(query.get('cat'), 'homelab')
    assert.equal(query.size, 5)
  }
})

test('Analytics sends a single Google event and strips unspecified fields even if Umami fails', (t) => {
  const previousWindow = globalThis.window
  const previousGtm = process.env.NEXT_PUBLIC_GTM_ID
  const previousGa = process.env.NEXT_PUBLIC_GA4_ID
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
    for (const [name, value] of [['NEXT_PUBLIC_GTM_ID', previousGtm], ['NEXT_PUBLIC_GA4_ID', previousGa]]) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  })
  const calls = []
  globalThis.window = { gtag: (...args) => calls.push(args), umami: { track() { throw new Error('blocked') } } }
  process.env.NEXT_PUBLIC_GTM_ID = 'GTM-TEST'
  process.env.NEXT_PUBLIC_GA4_ID = 'G-TEST'
  trackEvent('tool_completed', { tool_id: 'nas-raid', locale: 'en', email: 'private@example.com', result: 'private' })
  assert.deepEqual(window.dataLayer, [{ event: 'tool_completed', tool_id: 'nas-raid', locale: 'en' }])
  assert.equal(calls.length, 0)
  delete process.env.NEXT_PUBLIC_GTM_ID
  trackEvent('tool_started', { tool_id: 'nas-raid', locale: 'en' })
  assert.deepEqual(calls, [['event', 'tool_started', { tool_id: 'nas-raid', locale: 'en' }]])
  delete process.env.NEXT_PUBLIC_GA4_ID
  trackEvent('tool_view', { tool_id: 'nas-raid', locale: 'en' })
  assert.equal(calls.length, 1)
  delete globalThis.window
  assert.doesNotThrow(() => trackEvent('tool_view', { tool_id: 'nas-raid', locale: 'en' }))
})

test('Public availability follows localized content, draft state and local-only restrictions', () => {
  const article = { _status: 'published', slug: 'guide', title: 'Guide', translationStatus: { en: 'pending' } }
  assert.equal(isArticleAvailable(article, 'en'), true)
  assert.equal(isArticleAvailable({ ...article, title: null }, 'en'), false)
  assert.equal(isArticleAvailable({ ...article, _status: 'draft' }, 'en'), false)
  assert.equal(isArticleAvailable({ ...article, localOnly: true, originLocale: 'pt' }, 'en'), false)
})

test('Hreflang includes only existing, published, indexable translations', async () => {
  const docs = {
    pt: { slug: 'guia', title: 'Guia', _status: 'published' },
    en: { slug: 'guide', title: 'Guide', _status: 'published' },
    es: { slug: 'guia-es', title: 'Guía', _status: 'published', seo: { noIndex: true } },
  }
  const payload = { findByID: async ({ locale, fallbackLocale }) => { assert.equal(fallbackLocale, false); return docs[locale] } }
  assert.deepEqual(await getContentAlternates(payload, 'articles', 1), { pt: '/pt/guia', en: '/en/guide', 'x-default': '/pt/guia' })
})

test('Language switch resolves tools, institutional pages and categories by document ID', async () => {
  for (const collection of ['tools', 'pages', 'categories']) {
    const payload = {
      find: async (args) => ({ docs: args.collection === collection ? [{ id: 12 }] : [] }),
      findByID: async ({ id, locale }) => { assert.equal(id, 12); return { slug: `${collection}-${locale}` } },
    }
    assert.equal(await getLocalizedContentPath(payload, 'pt', 'en', ['original']), `/en/${collection}-en`)
    assert.equal(await getLocalizedContentPath(payload, 'pt', 'es', ['original']), `/es/${collection}-es`)
  }
})

test('Missing/local-only translations go to the target home, never an invented slug', async () => {
  const payload = { find: async () => ({ docs: [{ id: 1 }] }), findByID: async () => ({ slug: 'local', title: 'Local', localOnly: true, originLocale: 'pt' }) }
  assert.equal(await getLocalizedContentPath(payload, 'pt', 'en', ['local']), '/en')
  assert.equal(await getLocalizedContentPath(payload, 'pt', 'en', ['ferramentas', 'calculadora-nas-raid']), '/en/nas-raid-calculator')
  assert.equal(await getLocalizedContentPath(payload, 'pt', 'es', ['ferramentas']), '/es/ferramentas')
})

test('Locale redirect rejects external and backslash paths', () => {
  for (const path of ['//example.com', '/\\example.com', 'https://example.com', '/\nexample.com']) assert.equal(isSafeLocalPath(path), false)
  assert.equal(isSafeLocalPath('/en/nas-raid-calculator?disks=4'), true)
})

test('Empty translated categories are not advertised as hreflang targets', async () => {
  const payload = {
    findByID: async ({ locale }) => ({ slug: `category-${locale}`, name: 'Category' }),
    count: async ({ locale }) => ({ totalDocs: locale === 'es' ? 0 : 1 }),
  }
  assert.deepEqual(await getContentAlternates(payload, 'categories', 1), {
    pt: '/pt/category-pt', en: '/en/category-en', 'x-default': '/pt/category-pt',
  })
})
