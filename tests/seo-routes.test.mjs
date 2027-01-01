import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as site from '../src/lib/site.ts'
import * as availability from '../src/lib/contentAvailability.ts'
import { TOOLS_CATALOG } from '../src/lib/toolsCatalog.ts'

function loadRoute(path, mocks) {
  const exports = {}
  const source = ts.transpileModule(fs.readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(source, {
    exports, URLSearchParams,
    require(name) {
      if (!(name in mocks)) throw new Error(`Missing isolated dependency: ${name}`)
      return mocks[name]
    },
  })
  return exports
}

test('Sitemap uses actual public translations, excludes noindex, and keeps canonical NAS routes', async () => {
  const { default: sitemap } = loadRoute('../src/app/sitemap.ts', {
    '@payload-config': {},
    '@/lib/site': site,
    '@/lib/contentAvailability': availability,
    payload: { getPayload: async () => ({
      count: async () => ({ totalDocs: 0 }),
      find: async ({ collection, locale, where }) => {
        if (collection === 'categories') return { docs: [{ id: 1, slug: `category-${locale}`, updatedAt: '2026-12-01' }] }
        assert.equal(where._status.equals, 'published')
        if (collection === 'articles') return { docs: [
          { slug: `article-${locale}`, title: 'Guide', category: 1, updatedAt: '2026-12-01', translationStatus: { en: 'pending' } },
          { slug: 'private', title: 'Private', seo: { noIndex: true } },
          { slug: 'local-only', title: 'Local', localOnly: true, originLocale: 'pt' },
        ] }
        if (collection === 'tools') return { docs: [{ slug: locale === 'en' ? 'nas-raid-calculator' : 'calculadora-nas-raid', updatedAt: '2026-12-01' }] }
        return { docs: [{ slug: 'noindex-page', seo: { noIndex: true } }] }
      },
    }) },
  })
  const entries = await sitemap()
  const urls = entries.map((entry) => entry.url)
  for (const locale of ['pt', 'en', 'es']) {
    assert.ok(urls.includes(`${site.getSiteUrl()}/${locale}/article-${locale}`))
    assert.ok(!urls.includes(`${site.getSiteUrl()}/${locale}/ferramentas/calculadora-nas-raid`))
  }
  assert.ok(!urls.some((url) => /private|noindex-page/.test(url)))
  assert.ok(!urls.includes(`${site.getSiteUrl()}/en/local-only`))
  assert.equal(entries.find((entry) => entry.url.endsWith('/en/article-en')).lastModified, '2026-12-01')
})

test('Legacy NAS route redirects directly to canonical locale and preserves repeated campaign parameters', async () => {
  const route = loadRoute('../src/app/(site)/[locale]/ferramentas/[slug]/page.tsx', {
    'react/jsx-runtime': {},
    '@payload-config': {}, payload: {}, '@/lib/localizedPath': {},
    'next/navigation': { permanentRedirect: (url) => { throw new Error(`REDIRECT:${url}`) }, notFound() { throw new Error('404') } },
    '@/components/tools/InteractiveToolClient': {},
    '@/components/tools/ToolAnalyticsBoundary': { ToolAnalyticsBoundary: () => null },
    '@/components/AffiliateRecommendations': { AffiliateRecommendations: () => null },
    '@/lib/affiliateCatalog': { loadAffiliateCatalog: async () => [] },
    '@/lib/affiliateConfig': { getAffiliateRuntimeConfig: () => ({ enabled: false, tags: {}, enabledGlobalMarkets: ['US'] }) },
    '@/lib/toolsCatalog': { TOOLS_CATALOG }, '@/lib/site': site,
  })
  for (const locale of ['pt', 'en', 'es']) {
    const params = Promise.resolve({ locale, slug: 'calculadora-nas-raid' })
    const slug = locale === 'en' ? 'nas-raid-calculator' : 'calculadora-nas-raid'
    const metadata = await route.generateMetadata({ params })
    assert.equal(metadata.alternates.canonical, `${site.getSiteUrl()}/${locale}/${slug}`)
    await assert.rejects(route.default({ params, searchParams: Promise.resolve({ utm_source: 'mail', disk: ['1', '2'] }) }),
      { message: `REDIRECT:/${locale}/${slug}?utm_source=mail&disk=1&disk=2` })
  }
})
