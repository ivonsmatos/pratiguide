import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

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
  select: { id: true, slug: true, publishedAt: true },
})

if (due.docs.length === 0) {
  console.log(`SCHEDULER_IDLE now=${nowIso} due=0`)
  process.exit(0)
}

for (const doc of due.docs) {
  for (const loc of ['pt', 'en', 'es']) {
    await payload.update({
      collection: 'articles',
      id: doc.id,
      locale: loc,
      draft: false,
      overrideAccess: true,
      context: { skipTranslation: true },
      data: {
        _status: 'published',
      },
    })
  }
  console.log(`PUBLISHED_SCHEDULED id=${doc.id} slug=${doc.slug} publishedAt=${doc.publishedAt} locales=pt,en,es`)
}

process.exit(0)
