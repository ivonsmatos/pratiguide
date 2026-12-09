import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { getSiteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

export async function GET() {
  const base = getSiteUrl()
  const payload = await getPayload({ config: configPromise })
  const lines = [
    '# PratiGuide',
    '',
    'Practical, tested guides in PT, EN, and ES with direct answers, verified sources, and free interactive tools.',
    '',
  ]
  const glossary = await payload.count({
    collection: 'glossary',
  })

  for (const locale of ['pt', 'en', 'es'] as const) {
    lines.push(`## ${locale.toUpperCase()}`)
    lines.push('### Tools')
    lines.push(`- NAS and RAID Calculator: ${base}/${locale}/ferramentas/calculadora-nas-raid`)
    lines.push(`- Zigbee, Thread and Matter Comparator: ${base}/${locale}/ferramentas/comparador-zigbee`)
    lines.push(`- Homelab Security Checklist Generator: ${base}/${locale}/ferramentas/checklist-seguranca-homelab`)

    const articles = await payload.find({
      collection: 'articles',
      locale,
      where: { _status: { equals: 'published' } },
      limit: 1000,
      pagination: false,
      depth: 0,
      sort: '-publishedAt',
      select: {
        slug: true,
        title: true,
        category: true,
        translationStatus: true,
        seo: { noIndex: true },
      },
    })
    const validArticles = articles.docs.filter((article) => {
      if (!article.slug || !article.title || article.seo?.noIndex) return false
      if (locale === 'pt') return true
      const status =
        article.translationStatus && typeof article.translationStatus === 'object'
          ? (article.translationStatus as Record<string, string>)[locale]
          : undefined
      return status === 'published'
    })
    const activeCategoryIds = new Set(
      validArticles
        .map((article) =>
          typeof article.category === 'object' && article.category
            ? article.category.id
            : article.category,
        )
        .filter((id) => id !== null && id !== undefined),
    )
    const categories = await payload.find({
      collection: 'categories',
      locale,
      limit: 100,
      pagination: false,
      depth: 0,
      select: {
        slug: true,
        name: true,
      },
    })
    const activeCategories = categories.docs.filter(
      (category) => category.slug && activeCategoryIds.has(category.id),
    )
    if (activeCategories.length) {
      lines.push('### Categories')
      for (const category of activeCategories) {
        lines.push(`- ${category.name}: ${base}/${locale}/${category.slug}`)
      }
    }
    if (glossary.totalDocs > 0) {
      lines.push(`- Glossary: ${base}/${locale}/glossario`)
    }
    lines.push('### Articles')
    for (const article of validArticles) {
      lines.push(`- ${article.title}: ${base}/${locale}/${article.slug}`)
    }
    lines.push('')
  }

  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}
