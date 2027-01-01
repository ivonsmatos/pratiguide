import { INDEXNOW_KEY_LOCATION, notifyIndexNow } from '../src/lib/indexnow.ts'

const sitemapUrl = 'https://pratiguide.com/sitemap.xml'
const res = await fetch(sitemapUrl)
if (!res.ok) {
  throw new Error(`Falha ao ler sitemap (${res.status})`)
}
const xml = await res.text()
const urls = [...new Set([...xml.matchAll(/<loc>(https:\/\/pratiguide\.com\/[^<]*)<\/loc>/g)].map((m) => m[1]))]

if (!urls.length) throw new Error('Nenhuma URL encontrada no sitemap')

console.log(`Sitemap URLs encontradas: ${urls.length}`)
console.log(`Key location: ${INDEXNOW_KEY_LOCATION}`)
for (const locale of ['pt', 'en', 'es']) {
  const count = urls.filter((url) => new URL(url).pathname.split('/')[1] === locale).length
  console.log(`${locale}: ${count} URLs`)
  if (!count) throw new Error(`Sitemap sem URLs para o idioma ${locale}`)
}

if (process.argv.includes('--dry-run')) process.exit(0)

const result = await notifyIndexNow(urls, { force: true })
console.log('INDEXNOW_SUBMIT_ALL:', result)
if (!result.ok) {
  process.exit(1)
}
