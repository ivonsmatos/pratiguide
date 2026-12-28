import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import { translateDeep } from '../src/services/translate.ts'

if (!process.env.DATABASE_URI && fs.existsSync('.env')) {
  const envRaw = fs.readFileSync('.env', 'utf8')
  for (const line of envRaw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
}
if (process.env.DATABASE_URI?.includes('@db:')) {
  process.env.DATABASE_URI = process.env.DATABASE_URI.replace('@db:', '@127.0.0.1:')
}
process.env.LIBRETRANSLATE_URL = process.env.LIBRETRANSLATE_URL?.includes('libretranslate:')
  ? 'http://127.0.0.1:5000'
  : process.env.LIBRETRANSLATE_URL || 'http://127.0.0.1:5000'

const args = process.argv.slice(2)
const force = args.includes('--force')
const onlyEditorial = args.includes('--only-editorial')
const cacheOnly = args.includes('--cache-only')
const dryRun = args.includes('--dry-run')
const includeDrafts = args.includes('--include-drafts')
const sortDesc = args.includes('--newest-first')
const limitArg = args.find((a) => a.startsWith('--limit='))
const limit = limitArg ? Number.parseInt(limitArg.split('=')[1], 10) : 0
const idsArg = args.find((a) => a.startsWith('--ids='))
const explicitIds = idsArg
  ? new Set(
      idsArg
        .split('=')[1]
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    )
  : null
const concurrencyArg = args.find((a) => a.startsWith('--concurrency='))
const endpointsArg = args.find((a) => a.startsWith('--endpoints='))
const endpoints = endpointsArg
  ? endpointsArg
      .split('=')[1]
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
  : [process.env.LIBRETRANSLATE_URL]
const concurrency = Math.max(
  1,
  Math.min(
    8,
    concurrencyArg ? Number.parseInt(concurrencyArg.split('=')[1], 10) : endpoints.length,
  ),
)
const cachePathArg = args.find((a) => a.startsWith('--cache='))
const cachePath = cachePathArg ? cachePathArg.split('=')[1] : null

function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96)
    .replace(/-$/g, '')
}

function getEditorialSlugsFromDocs() {
  const dir = path.resolve(process.cwd(), 'docs/artigos')
  if (!fs.existsSync(dir)) return new Set()
  const files = fs.readdirSync(dir).filter((f) => /^\d{3}-.+\.md$/.test(f))
  const slugs = new Set()
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8')
    const fmMatch = raw.match(/slug:\s*["']?([a-z0-9-]+)["']?/i)
    if (fmMatch?.[1]) {
      slugs.add(fmMatch[1])
    } else {
      slugs.add(file.replace(/^\d{3}-/, '').replace(/\.md$/, ''))
    }
  }
  return slugs
}

async function waitForLibreTranslate(url, timeoutMs = 45_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url.replace(/\/$/, '')}/languages`, {
        signal: AbortSignal.timeout(4000),
      })
      if (res.ok) return true
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
  throw new Error(`LibreTranslate not reachable at ${url}`)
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

async function main() {
  if (!cacheOnly && !dryRun) {
    console.log(`Checking ${endpoints.length} LibreTranslate endpoint(s): ${endpoints.join(', ')}...`)
    await Promise.all(endpoints.map((ep) => waitForLibreTranslate(ep, 90_000)))
    console.log(`All ${endpoints.length} LibreTranslate endpoint(s) ready.`)
  } else if (dryRun) {
    console.log('Running in --dry-run mode (no HTTP calls, no DB writes).')
  } else {
    console.log('Running in --cache-only mode (no LibreTranslate HTTP calls).')
  }

  const { default: configPromise } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config: configPromise })

  const glossaryRes = await payload.find({
    collection: 'glossary',
    limit: 500,
    pagination: false,
    depth: 0,
  })
  const terms = glossaryRes.docs.flatMap((doc) => {
    if (typeof doc.term !== 'string') return []
    return [
      {
        term: doc.term,
        en: typeof doc.en === 'string' ? doc.en : undefined,
        es: typeof doc.es === 'string' ? doc.es : undefined,
        doNotTranslate: doc.doNotTranslate === true,
      },
    ]
  })

  const articlesRes = await payload.find({
    collection: 'articles',
    locale: 'pt',
    draft: includeDrafts,
    overrideAccess: includeDrafts,
    ...(includeDrafts ? {} : { where: { _status: { equals: 'published' } } }),
    limit: 1000,
    pagination: false,
    depth: 0,
    sort: sortDesc ? '-publishedAt' : 'id',
  })

  const editorialSlugs = onlyEditorial ? getEditorialSlugsFromDocs() : null

  let skippedLocalOnly = 0
  let targets = articlesRes.docs.filter((doc) => {
    if (explicitIds && !explicitIds.has(String(doc.id))) return false
    if (doc.localOnly === true || (doc.originLocale && doc.originLocale !== 'pt')) {
      skippedLocalOnly++
      return false
    }
    if (editorialSlugs && !editorialSlugs.has(String(doc.slug))) return false
    if (force) return true
    const st =
      doc.translationStatus && typeof doc.translationStatus === 'object' ? doc.translationStatus : {}
    return st.en !== 'published' || st.es !== 'published'
  })

  if (limit > 0) {
    targets = targets.slice(0, limit)
  }

  console.log(
    `Found ${targets.length} articles to translate (skippedLocalOnly=${skippedLocalOnly}, concurrency=${concurrency}).`,
  )
  if (dryRun) {
    console.log('DRY_RUN_COMPLETE:', { toTranslate: targets.length, skippedLocalOnly })
    process.exit(0)
  }
  if (targets.length === 0) {
    process.exit(0)
  }

  let cache = {}
  if (cachePath && fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'))
    } catch {
      cache = {}
    }
  }

  let completed = 0
  let failed = 0
  const startedAt = Date.now()

  async function processArticle(source, workerEndpoint) {
    const articleId = String(source.id)
    const st =
      source.translationStatus && typeof source.translationStatus === 'object'
        ? { en: 'pending', es: 'pending', ...source.translationStatus }
        : { en: 'pending', es: 'pending' }

    const neededLocales = (['en', 'es']).filter((loc) => force || st[loc] !== 'published')
    if (neededLocales.length === 0) return

    let enBundleForPivot = cache[`${source.slug}:en`] || null

    for (const locale of neededLocales) {
      const t0 = Date.now()
      try {
        const cacheKey = `${source.slug}:${locale}`
        let translatedBundle = cache[cacheKey]

        if (!translatedBundle) {
          if (cacheOnly) {
            continue
          }

          // For ES, pivot directly from EN when available (avoids redundant PT->EN inside Argos Translate)
          let sourcePayload
          let sourceLang = 'pt'
          if (locale === 'es' && enBundleForPivot) {
            sourceLang = 'en'
            sourcePayload = {
              title: enBundleForPivot.title,
              excerpt: enBundleForPivot.excerpt,
              content: enBundleForPivot.content,
              seo: enBundleForPivot.seo,
              answer: {
                ...(enBundleForPivot.answerWithoutTakeaways ?? {}),
                keyTakeaways: (enBundleForPivot.translatedTakeawayTexts ?? []).map((text) => ({
                  text,
                })),
              },
            }
          } else {
            sourcePayload = {
              title: String(source.title ?? ''),
              excerpt: String(source.excerpt ?? ''),
              content: source.content,
              seo: source.seo,
              answer: source.answer,
            }
          }

          const translatedAll = await translateDeep(sourcePayload, locale, terms, sourceLang, workerEndpoint)

          const title = String(translatedAll.title ?? '').trim()
          const excerpt = String(translatedAll.excerpt ?? '').trim()
          const content = stripBlockIds(translatedAll.content)
          const seo = translatedAll.seo
            ? {
                ...translatedAll.seo,
                metaTitle: clampText(translatedAll.seo.metaTitle ?? title, 60),
                metaDescription: clampText(translatedAll.seo.metaDescription ?? excerpt, 160),
              }
            : undefined
          const translatedTakeawayTexts = Array.isArray(translatedAll.answer?.keyTakeaways)
            ? translatedAll.answer.keyTakeaways.map((takeaway) =>
                typeof takeaway?.text === 'string' ? takeaway.text.trim() : '',
              )
            : []
          const answerWithoutTakeaways = translatedAll.answer
            ? Object.fromEntries(
                Object.entries(translatedAll.answer).filter(([key]) => key !== 'keyTakeaways'),
              )
            : translatedAll.answer

          translatedBundle = {
            title,
            excerpt,
            content,
            seo,
            answerWithoutTakeaways,
            translatedTakeawayTexts,
          }
          if (cachePath) {
            cache[cacheKey] = translatedBundle
          }
        }

        if (locale === 'en') {
          enBundleForPivot = translatedBundle
        }

        let translatedSlug = slugify(translatedBundle.title) || `article-${articleId}`
        const collision = await payload.find({
          collection: 'articles',
          locale,
          where: {
            and: [{ slug: { equals: translatedSlug } }, { id: { not_equals: source.id } }],
          },
          limit: 1,
          depth: 0,
        })
        if (collision.docs.length > 0) {
          translatedSlug = `${translatedSlug}-${articleId}`
        }

        st[locale] = 'published'

        const sourceTakeaways = Array.isArray(source.answer?.keyTakeaways)
          ? source.answer.keyTakeaways
          : []
        const answerPayload = translatedBundle.answerWithoutTakeaways
          ? {
              ...translatedBundle.answerWithoutTakeaways,
              keyTakeaways: sourceTakeaways.map((orig, idx) => ({
                id: orig.id,
                text:
                  translatedBundle.translatedTakeawayTexts?.[idx] || String(orig.text ?? ''),
              })),
            }
          : undefined

        await payload.update({
          collection: 'articles',
          id: source.id,
          locale,
          data: {
            title: translatedBundle.title,
            slug: translatedSlug,
            excerpt: translatedBundle.excerpt,
            content: translatedBundle.content,
            seo: {
              ...(translatedBundle.seo ?? {}),
              metaTitle: clampText(translatedBundle.seo?.metaTitle ?? translatedBundle.title, 60),
              metaDescription: clampText(
                translatedBundle.seo?.metaDescription ?? translatedBundle.excerpt,
                160,
              ),
            },
            answer: answerPayload,
            translationStatus: { ...st },
            _status: source._status === 'draft' ? 'draft' : 'published',
          },
          draft: source._status === 'draft',
          overrideAccess: true,
          context: { skipTranslation: true },
        })

        console.log(
          `[OK] #${articleId} [${locale}] (${((Date.now() - t0) / 1000).toFixed(1)}s) -> /${locale}/${translatedSlug}`,
        )
      } catch (err) {
        failed++
        console.error(`[FAIL] #${articleId} [${locale}]:`, err instanceof Error ? err.message : err)
      }
    }

    completed++
    if (cachePath) {
      fs.mkdirSync(path.dirname(cachePath), { recursive: true })
      fs.writeFileSync(cachePath, JSON.stringify(cache))
    }
  }

  let nextIdx = 0
  async function worker(workerIndex) {
    const workerEndpoint = endpoints[workerIndex % endpoints.length]
    while (nextIdx < targets.length) {
      const idx = nextIdx++
      await processArticle(targets[idx], workerEndpoint)
    }
  }

  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)))

  if (cachePath) {
    fs.mkdirSync(path.dirname(cachePath), { recursive: true })
    fs.writeFileSync(cachePath, JSON.stringify(cache))
  }

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1)
  console.log(`DONE: processed=${completed}/${targets.length}, failed=${failed}, elapsed=${elapsed}s`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
