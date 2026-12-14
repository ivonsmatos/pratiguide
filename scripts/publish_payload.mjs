import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { getPayload } from 'payload'

const limitArgIndex = process.argv.indexOf('--limit')
const limit = limitArgIndex >= 0 ? Number(process.argv[limitArgIndex + 1] ?? 0) : 0
const refresh = process.argv.includes('--refresh')
const pythonArgs = ['scripts/publish_remaining.py', '--payload-bundle']
if (limit > 0) pythonArgs.push('--limit', String(limit))
if (refresh) pythonArgs.push('--include-existing')

const generated = spawnSync('python', pythonArgs, {
  cwd: process.cwd(),
  encoding: 'utf8',
  maxBuffer: 100 * 1024 * 1024,
})
if (generated.status !== 0) {
  process.stderr.write(generated.stderr || generated.stdout)
  process.exit(generated.status ?? 1)
}

const bundle = JSON.parse(generated.stdout)
if (!Array.isArray(bundle.articles) || !Array.isArray(bundle.categories)) {
  throw new Error('Pacote de publicação inválido')
}

if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI
    .replace('@db:', '@127.0.0.1:')
    .replace('@postgres:', '@127.0.0.1:')
}

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

const authors = await payload.find({
  collection: 'authors',
  limit: 1,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
if (!authors.docs[0]) throw new Error('Nenhum autor existe no CMS')
const authorId = authors.docs[0].id

const currentCategories = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 100,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const categoryIds = new Map(
  currentCategories.docs.map((category) => [String(category.slug), category.id]),
)

for (const category of bundle.categories) {
  if (categoryIds.has(category.slug)) continue
  const created = await payload.create({
    collection: 'categories',
    locale: 'pt',
    data: {
      name: category.name,
      slug: category.slug,
      description: `Guias práticos de ${String(category.name).toLowerCase()}, com fontes oficiais, testes e critérios verificáveis.`,
      order: categoryIds.size + 1,
    },
    overrideAccess: true,
  })
  categoryIds.set(category.slug, created.id)
  process.stdout.write(`CATEGORY_CREATED ${category.slug} id=${created.id}\n`)
}

const currentArticles = await payload.find({
  collection: 'articles',
  locale: 'pt',
  limit: 1000,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const existingBySlug = new Map(
  currentArticles.docs.map((article) => [String(article.slug), article]),
)
const existingSlugs = new Set(existingBySlug.keys())
let published = 0
let skipped = 0
let updated = 0

const EDITORIAL_LINES = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300])

for (const item of bundle.articles) {
  if (existingSlugs.has(item.data.slug)) {
    if (refresh && !EDITORIAL_LINES.has(item.line)) {
      const categoryId = categoryIds.get(item.categorySlug)
      if (!categoryId) throw new Error(`Categoria ausente: ${item.categorySlug}`)
      const current = existingBySlug.get(item.data.slug)
      const missingPortugueseTakeaways =
        Array.isArray(current.answer?.keyTakeaways) &&
        current.answer.keyTakeaways.some((takeaway) => !takeaway?.text)
      await payload.update({
        collection: 'articles',
        id: current.id,
        locale: 'pt',
        data: {
          ...item.data,
          category: categoryId,
          author: authorId,
        },
        draft: false,
        overrideAccess: true,
        context: { skipTranslation: true },
      })
      if (missingPortugueseTakeaways) {
        await payload.jobs.queue({
          task: 'translate-article',
          input: { articleId: String(current.id), locale: 'en' },
        })
        process.stdout.write(`REQUEUED_EN id=${current.id} slug=${item.data.slug}\n`)
      }
      updated += 1
      if (updated === 1 || updated % 20 === 0 || updated === bundle.articles.length - 1) {
        process.stdout.write(
          `UPDATED ${updated}/${bundle.articles.length - 1} line=${item.line} id=${current.id} slug=${item.data.slug}\n`,
        )
      }
      continue
    }
    skipped += 1
    continue
  }
  const categoryId = categoryIds.get(item.categorySlug)
  if (!categoryId) throw new Error(`Categoria ausente: ${item.categorySlug}`)
  const data = {
    ...item.data,
    category: categoryId,
    author: authorId,
  }
  const created = await payload.create({
    collection: 'articles',
    locale: 'pt',
    data,
    draft: false,
    overrideAccess: true,
  })
  existingSlugs.add(String(created.slug))
  published += 1
  if (published === 1 || published % 10 === 0 || published === bundle.articles.length) {
    process.stdout.write(
      `PUBLISHED ${published}/${bundle.articles.length} line=${item.line} id=${created.id} slug=${created.slug} words=${item.metrics.body_words}\n`,
    )
  }
}

const expected = 300
const finalArticles = await payload.find({
  collection: 'articles',
  locale: 'pt',
  limit: 1000,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const finalSlugs = new Set(finalArticles.docs.map((article) => String(article.slug)))
process.stdout.write(
  `${JSON.stringify({ published, updated, skipped, totalArticles: finalArticles.totalDocs, calendarTarget: expected })}\n`,
)

if (finalSlugs.size < expected) {
  process.stderr.write(`Contagem final abaixo do calendário: ${finalSlugs.size}/${expected}\n`)
  process.exit(3)
}

process.exit(0)
