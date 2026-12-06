import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { formatDateByLocale, formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; category?: string }>
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  return {
    title: formatSeoTitle(`${copy.searchButton}: ${copy.allGuides}`),
    description: copy.footerTagline,
    robots: { index: false, follow: true },
    alternates: { canonical: `${getSiteUrl()}/${locale}/busca` },
  }
}

export default async function SearchPage({ params, searchParams }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = uiCopy[locale]
  const filters = await searchParams
  const query = (filters.q ?? '').trim()
  const category = (filters.category ?? '').trim().toLowerCase()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'articles',
    locale,
    where: { _status: { equals: 'published' } },
    depth: 1,
    limit: 350,
    sort: '-publishedAt',
  })
  const articles = result.docs.filter((article) => {
    if (!article.title || !article.slug) return false
    const title = String(article.title ?? '').toLowerCase()
    const excerpt = String(article.excerpt ?? '').toLowerCase()
    const categoryName =
      typeof article.category === 'object' && article.category
        ? String(article.category.name ?? '').toLowerCase()
        : ''
    return (
      (!query || title.includes(query.toLowerCase()) || excerpt.includes(query.toLowerCase())) &&
      (!category || categoryName.includes(category))
    )
  })

  return (
    <main className="search-page site-container">
      <div className="article-breadcrumbs" aria-label="Breadcrumb">
        <a href={`/${locale}`}>{copy.home}</a>
        <span>/</span>
        <span>{copy.allGuides}</span>
      </div>
      <header>
        <span className="section-kicker">PratiGuide</span>
        <h1>{query ? `${copy.searchButton}: “${query}”` : copy.allGuides}</h1>
        <form action={`/${locale}/busca`} className="large-search">
          <input name="q" defaultValue={query} placeholder={copy.searchPlaceholder} />
          <button type="submit">{copy.searchButton}</button>
        </form>
      </header>
      <div className="search-results">
        {articles.length ? (
          articles.map((article) => {
            const catName =
              typeof article.category === 'object' && article.category
                ? String(article.category.name ?? 'PratiGuide')
                : 'PratiGuide'
            const pubDate = formatDateByLocale(article.publishedAt ?? article.createdAt, locale, true)
            return (
              <article key={article.id}>
                <span>
                  {catName} • {pubDate}
                </span>
                <h2>
                  <a href={`/${locale}/${article.slug}`}>{article.title}</a>
                </h2>
                <p>{article.excerpt}</p>
              </article>
            )
          })
        ) : (
          <div className="empty-results">
            <h2>{copy.emptyCategory}</h2>
            <p>{copy.practicalGuideDesc}</p>
          </div>
        )}
      </div>
    </main>
  )
}
