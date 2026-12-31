import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

// Read-only sample audit. Pass a staging origin to validate a deployment.
const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
const origin = new URL(option('--base', 'https://pratiguide.com')).origin
const limit = Number(option('--limit', '18'))
if (!Number.isInteger(limit) || limit < 3 || limit > 2000) throw new Error('--limit must be between 3 and 2000')
const output = option('--output', 'tmp/seo-audit.json')
const fetchPage = (url) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
const decode = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"')
const sitemap = await fetchPage(`${origin}/sitemap.xml`)
if (!sitemap.ok) throw new Error(`Sitemap HTTP ${sitemap.status}`)
const xml = await sitemap.text()
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => decode(match[1]))
const canonicalOrigins = new Set(urls.map((url) => new URL(url).origin))
const paths = [...new Set(urls.map((url) => new URL(url).pathname))]
const selected = new Set()
// Represent each language and template before filling with sitemap entries.
for (const locale of ['pt', 'en', 'es']) {
  for (const path of [`/${locale}`, `/${locale}/categorias`, `/${locale}/ferramentas`, `/${locale}/${locale === 'en' ? 'nas-raid-calculator' : 'calculadora-nas-raid'}`]) {
    if (selected.size < limit) selected.add(path)
  }
}
for (const locale of ['pt', 'en', 'es']) {
  const lastPath = paths.filter((path) => path.startsWith(`/${locale}/`)).at(-1)
  if (lastPath && selected.size < limit) selected.add(lastPath)
}
for (let index = 0; selected.size < limit && index < paths.length; index++) {
  for (const locale of ['pt', 'en', 'es']) {
    const path = paths.filter((item) => item.startsWith(`/${locale}/`))[index]
    if (path && selected.size < limit) selected.add(path)
  }
}
const rows = []
for (const path of selected) {
  try {
    const response = await fetchPage(`${origin}${path}`)
    const html = await response.text()
    const tags = [...html.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map(([tag]) =>
      Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)])),
    )
    const canonical = tags.find((tag) => tag.rel === 'canonical')?.href
    const robots = tags.find((tag) => tag.name === 'robots')?.content || ''
    const alternates = tags.filter((tag) => tag.rel === 'alternate' && (tag.hrefLang || tag.hreflang))
      .map((tag) => ({ language: tag.hrefLang || tag.hreflang, url: tag.href }))
    const problems = []
    if (response.status !== 200) problems.push(`HTTP ${response.status}`)
    if (response.redirected) problems.push('redirect')
    if (!canonical) problems.push('missing canonical')
    else if (new URL(canonical).pathname !== path) problems.push('canonical path differs')
    if (/noindex/i.test(robots) && paths.includes(path)) problems.push('noindex in sitemap')
    rows.push({ path, status: response.status, finalUrl: response.url, canonical, robots, alternates, problems })
  } catch (error) {
    rows.push({ path, problems: [error.message] })
  }
}
const report = { checkedAt: new Date().toISOString(), origin, sitemapCount: urls.length, duplicateUrls: urls.length - new Set(urls).size, canonicalOrigins: [...canonicalOrigins], sampled: rows.length, rows }
await mkdir(dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify({ output, sitemapCount: urls.length, sampled: rows.length, findings: rows.filter((row) => row.problems.length) }, null, 2))
if (rows.some((row) => row.problems.length)) process.exitCode = 1
