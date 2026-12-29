import configPromise from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import { getSiteUrl } from '@/lib/site'

// Cached for 1h at Cloudflare Edge via Cache Rule; kept dynamic on origin to avoid DB calls at build time.
export const dynamic = 'force-dynamic'

const TOOL_SLUGS = ['comparador-zigbee', 'checklist-seguranca-homelab']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl()
  const payload = await getPayload({ config: configPromise })
  const entries: MetadataRoute.Sitemap = []
  const glossaryCount = await payload.count({
    collection: 'glossary',
  })

  for (const locale of ['pt', 'en', 'es'] as const) {
    entries.push({ url: `${base}/${locale}`, changeFrequency: 'weekly', priority: 1 })
    entries.push({ url: `${base}/${locale}/categorias`, changeFrequency: 'weekly', priority: 0.85 })
    entries.push({ url: `${base}/${locale}/ferramentas`, changeFrequency: 'monthly', priority: 0.85 })
    for (const toolSlug of TOOL_SLUGS) {
      entries.push({ url: `${base}/${locale}/ferramentas/${toolSlug}`, changeFrequency: 'monthly', priority: 0.85 })
    }
    if (glossaryCount.totalDocs > 0) {
      entries.push({ url: `${base}/${locale}/glossario`, changeFrequency: 'monthly', priority: 0.7 })
    }

    const pages = await payload.find({
      collection: 'pages',
      locale,
      where: { _status: { equals: 'published' } },
      limit: 50,
      pagination: false,
      depth: 0,
      select: {
        slug: true,
        updatedAt: true,
        seo: { noIndex: true },
      },
    })
    for (const page of pages.docs) {
      if (page.slug && !page.seo?.noIndex) {
        entries.push({
          url: `${base}/${locale}/${page.slug}`,
          lastModified: page.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.6,
        })
      }
    }

    const tools = await payload.find({
      collection: 'tools',
      locale,
      where: { _status: { equals: 'published' } },
      limit: 50,
      pagination: false,
      depth: 0,
      select: {
        slug: true,
        updatedAt: true,
        seo: { noIndex: true },
      },
    })
    for (const tool of tools.docs) {
      if (tool.slug && !tool.seo?.noIndex) {
        entries.push({
          url: `${base}/${locale}/${tool.slug}`,
          lastModified: tool.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.85,
        })
      }
    }

    const articles = await payload.find({
      collection: 'articles',
      locale,
      where: { _status: { equals: 'published' } },
      limit: 1000,
      pagination: false,
      depth: 0,
      select: {
        slug: true,
        title: true,
        category: true,
        updatedAt: true,
        publishedAt: true,
        createdAt: true,
        translationStatus: true,
        originLocale: true,
        localOnly: true,
        seo: { noIndex: true },
      },
    })
    const validArticles = articles.docs.filter((article) => {
      if (!article.slug || !article.title || article.seo?.noIndex) return false
      if (article.localOnly === true) {
        return article.originLocale === locale
      }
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
        updatedAt: true,
      },
    })
    for (const category of categories.docs) {
      if (category.slug && activeCategoryIds.has(category.id)) {
        entries.push({
          url: `${base}/${locale}/${category.slug}`,
          lastModified: category.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.85,
        })
      }
    }
    for (const article of validArticles) {
      entries.push({
        url: `${base}/${locale}/${article.slug}`,
        lastModified: article.updatedAt ?? article.publishedAt ?? article.createdAt,
        changeFrequency: 'monthly',
        priority: 0.8,
      })
    }
  }

  return entries
}
