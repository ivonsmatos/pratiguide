import { INDEXNOW_KEY_LOCATION, notifyIndexNow } from '../src/lib/indexnow.ts'

const sitemapUrl = 'https://pratiguide.com/sitemap.xml'
const res = await fetch(sitemapUrl)
if (!res.ok) {
  throw new Error(`Falha ao ler sitemap (${res.status})`)
}
const xml = await res.text()
const urls = [...xml.matchAll(/<loc>(https:\/\/pratiguide\.com\/[^<]+)<\/loc>/g)].map((m) => m[1])

console.log(`Sitemap URLs encontradas: ${urls.length}`)
console.log(`Key location: ${INDEXNOW_KEY_LOCATION}`)

const result = await notifyIndexNow(urls, { force: true })
console.log('INDEXNOW_SUBMIT_ALL:', result)
if (!result.ok) {
  process.exit(1)
}
