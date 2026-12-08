import fs from 'node:fs'
import { getPayload } from 'payload'

function loadLocalEnv() {
  if (!fs.existsSync('.env')) return {}
  const out = {}
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

function stripBlockIds(value) {
  if (Array.isArray(value)) return value.map(stripBlockIds)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      if (k === 'id' && typeof v === 'string' && v.length >= 16) continue
      out[k] = stripBlockIds(v)
    }
    return out
  }
  return value
}

function clampText(value, maxLen) {
  if (typeof value !== 'string') return undefined
  const clean = value.replace(/\s+/g, ' ').trim()
  if (!clean) return undefined
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, maxLen)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice
  return cut.replace(/[\s,.;:!?-]+$/, '').trim()
}

async function main() {
  const mode = process.argv[2] // 'export' or 'import'
  const dumpPath = process.argv[3]
  if (!mode || !dumpPath) {
    throw new Error('Usage: tsx scripts/sync_translations_to_neon.mjs <export|import> <jsonPath>')
  }

  const envMap = loadLocalEnv()
  if (!process.env.PAYLOAD_SECRET && envMap.PAYLOAD_SECRET) {
    process.env.PAYLOAD_SECRET = envMap.PAYLOAD_SECRET
  }
  if (mode === 'export') {
    const localUri = (process.env.DATABASE_URI || envMap.DATABASE_URI || '').replace('@db:', '@127.0.0.1:')
    process.env.DATABASE_URI = localUri
  }

  const { default: configPromise } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config: configPromise })

  if (mode === 'export') {
    const ptArticles = await payload.find({
      collection: 'articles',
      locale: 'pt',
      where: { _status: { equals: 'published' } },
      limit: 500,
      pagination: false,
      depth: 0,
      sort: 'id',
    })

    const exported = []
    for (const ptDoc of ptArticles.docs) {
      const st =
        ptDoc.translationStatus && typeof ptDoc.translationStatus === 'object'
          ? ptDoc.translationStatus
          : {}
      const localesData = {}
      for (const loc of ['en', 'es']) {
        if (st[loc] !== 'published') continue
        const locDoc = await payload.findByID({
          collection: 'articles',
          id: ptDoc.id,
          locale: loc,
          draft: false,
          depth: 0,
        })
        if (!locDoc?.title || !locDoc?.slug) continue
        localesData[loc] = {
          title: locDoc.title,
          slug: locDoc.slug,
          excerpt: locDoc.excerpt,
          content: stripBlockIds(locDoc.content),
          seo: {
            ...(locDoc.seo ?? {}),
            metaTitle: clampText(locDoc.seo?.metaTitle ?? locDoc.title, 60),
            metaDescription: clampText(locDoc.seo?.metaDescription ?? locDoc.excerpt, 160),
          },
          answer: locDoc.answer,
          takeawayTexts: Array.isArray(locDoc.answer?.keyTakeaways)
            ? locDoc.answer.keyTakeaways.map((kt) => String(kt?.text ?? '').trim())
            : [],
        }
      }
      if (Object.keys(localesData).length > 0) {
        exported.push({
          ptSlug: ptDoc.slug,
          translationStatus: st,
          locales: localesData,
        })
      }
    }

    fs.writeFileSync(dumpPath, JSON.stringify(exported))
    console.log(`EXPORTED ${exported.length} articles with EN/ES translations to ${dumpPath}`)
    process.exit(0)
  }

  if (mode === 'import') {
    const items = JSON.parse(fs.readFileSync(dumpPath, 'utf8'))
    const targetArticles = await payload.find({
      collection: 'articles',
      locale: 'pt',
      limit: 500,
      pagination: false,
      depth: 0,
    })
    const byPtSlug = new Map(targetArticles.docs.map((d) => [String(d.slug), d]))

    let synced = 0
    let failed = 0
    for (const item of items) {
      const targetDoc = byPtSlug.get(String(item.ptSlug))
      if (!targetDoc) {
        console.warn(`[SKIP] PT slug not found in target DB: ${item.ptSlug}`)
        continue
      }
      const st =
        targetDoc.translationStatus && typeof targetDoc.translationStatus === 'object'
          ? { en: 'pending', es: 'pending', ...targetDoc.translationStatus }
          : { en: 'pending', es: 'pending' }

      const sourceTakeaways = Array.isArray(targetDoc.answer?.keyTakeaways)
        ? targetDoc.answer.keyTakeaways
        : []

      for (const loc of ['en', 'es']) {
        const data = item.locales[loc]
        if (!data) continue
        try {
          st[loc] = 'published'
          const answerWithoutTakeaways = data.answer
            ? Object.fromEntries(Object.entries(data.answer).filter(([k]) => k !== 'keyTakeaways'))
            : undefined
          const answerPayload = answerWithoutTakeaways
            ? {
                ...answerWithoutTakeaways,
                keyTakeaways: sourceTakeaways.map((orig, idx) => ({
                  id: orig.id,
                  text: data.takeawayTexts?.[idx] || String(orig.text ?? ''),
                })),
              }
            : undefined

          await payload.update({
            collection: 'articles',
            id: targetDoc.id,
            locale: loc,
            data: {
              title: data.title,
              slug: data.slug,
              excerpt: data.excerpt,
              content: data.content,
              seo: data.seo,
              answer: answerPayload,
              translationStatus: { ...st },
              _status: 'published',
            },
            draft: false,
            overrideAccess: true,
            context: { skipTranslation: true },
          })
          synced++
          console.log(`[NEON OK] #${targetDoc.id} [${loc}] -> /${loc}/${data.slug}`)
        } catch (err) {
          failed++
          console.error(
            `[NEON FAIL] #${targetDoc.id} [${loc}]:`,
            err instanceof Error ? err.message : err,
          )
        }
      }
    }
    console.log(`IMPORT DONE: synced=${synced}, failed=${failed}`)
    process.exit(failed > 0 ? 1 : 0)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
