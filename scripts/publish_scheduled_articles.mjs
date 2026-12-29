import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'
import { INDEXNOW_HOST, notifyIndexNow } from '../src/lib/indexnow.ts'

const envRaw = readFileSync('.env', 'utf8')
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (!m) continue
  let val = m[2].trim().replace(/^["']|["']$/g, '')
  if (m[1] === 'DATABASE_URI') {
    val = val.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
  }
  if (!process.env[m[1]]) process.env[m[1]] = val
}
if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI
    .replace('@db:', '@127.0.0.1:')
    .replace('@postgres:', '@127.0.0.1:')
}

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

const nowIso = new Date().toISOString()

const due = await payload.find({
  collection: 'articles',
  locale: 'pt',
  draft: true,
  overrideAccess: true,
  where: {
    and: [
      { _status: { equals: 'draft' } },
      { publishedAt: { exists: true } },
      { publishedAt: { less_than_equal: nowIso } },
      { manualPublishOnly: { not_equals: true } },
    ],
  },
  limit: 50,
  depth: 0,
  select: { id: true, slug: true, publishedAt: true, localOnly: true, originLocale: true },
})

if (due.docs.length === 0) {
  console.log(`SCHEDULER_IDLE now=${nowIso} due=0`)
  process.exit(0)
}

const publishedUrls = []
for (const doc of due.docs) {
  const targetLocales =
    doc.localOnly && doc.originLocale && ['pt', 'en', 'es'].includes(String(doc.originLocale))
      ? [String(doc.originLocale)]
      : ['pt', 'en', 'es']

  for (const loc of targetLocales) {
    const updated = await payload.update({
      collection: 'articles',
      id: doc.id,
      locale: loc,
      draft: false,
      overrideAccess: true,
      context: { skipTranslation: true, skipIndexNow: true },
      data: {
        _status: 'published',
      },
      select: { slug: true },
    })
    if (updated?.slug) {
      publishedUrls.push(`https://${INDEXNOW_HOST}/${loc}/${updated.slug}`)
    }
  }
  console.log(`PUBLISHED_SCHEDULED id=${doc.id} slug=${doc.slug} publishedAt=${doc.publishedAt} locales=${targetLocales.join(',')}`)
}

if (publishedUrls.length) {
  const res = await notifyIndexNow(publishedUrls, { force: true })
  console.log('INDEXNOW_CRON:', res)
}

process.exit(0)
