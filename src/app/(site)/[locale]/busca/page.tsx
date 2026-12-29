import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload, type Where } from 'payload'
import { PortalPagination } from '@/components/PortalPagination'
import { PortalSidebar } from '@/components/PortalSidebar'
import {
  formatDateByLocale,
  formatSeoTitle,
  getCoverForArticle,
  getNicheCoverPool,
  getShortCategoryLabel,
  getSiteUrl,
  isLocale,
  uiCopy,
} from '@/lib/site'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; category?: string; page?: string }>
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

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export default async function SearchPage({ params, searchParams }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = uiCopy[locale]
  const filters = await searchParams
  const query = (filters.q ?? '').trim()
  const normalizedQuery = normalizeSearchText(query)
  const categoryFilter = normalizeSearchText(filters.category ?? '')
  const payload = await getPayload({ config: configPromise })

  const publishedInLocaleWhere: Where =
    locale === 'pt'
      ? {
          and: [
            { _status: { equals: 'published' } },
            {
              or: [
                { localOnly: { not_equals: true } },
                { originLocale: { equals: 'pt' } },
              ],
            },
          ],
        }
      : {
          and: [
            { _status: { equals: 'published' } },
            { title: { exists: true } },
            { slug: { exists: true } },
            {
              or: [
                { localOnly: { not_equals: true } },
                { originLocale: { equals: locale } },
              ],
            },
          ],
        }

  const [result, categoriesResult] = await Promise.all([
    payload.find({
      collection: 'articles',
      locale,
      where: publishedInLocaleWhere,
      depth: 0,
      limit: 2000,
      pagination: false,
      sort: '-publishedAt',
      select: {
        title: true,
        slug: true,
        excerpt: true,
        category: true,
        publishedAt: true,
        createdAt: true,
      },
    }),
    payload.find({
      collection: 'categories',
      locale,
      limit: 100,
      pagination: false,
      sort: 'order',
      depth: 0,
      select: {
        name: true,
        slug: true,
        order: true,
      },
    }),
  ])

  const categoryById = new Map(
    categoriesResult.docs.map((cat) => [
      String(cat.id),
      { name: String(cat.name ?? 'PratiGuide'), slug: cat.slug ? String(cat.slug) : undefined },
    ]),
  )

  const queryTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : []

  const filtered = result.docs.filter((article) => {
    if (!article.title || !article.slug) return false
    const catId =
      typeof article.category === 'object' && article.category
        ? String(article.category.id)
        : article.category !== null && article.category !== undefined
          ? String(article.category)
          : ''
    const catMeta = categoryById.get(catId)
    const categoryName = normalizeSearchText(catMeta?.name ?? '')
    const categorySlug = normalizeSearchText(catMeta?.slug ?? '')
    const haystack = normalizeSearchText(
      `${String(article.title ?? '')} ${String(article.excerpt ?? '')} ${String(article.slug ?? '').replace(/-/g, ' ')} ${categoryName}`,
    )
    const matchesQuery =
      queryTokens.length === 0 || queryTokens.every((token) => haystack.includes(token))
    const matchesCategory =
      !categoryFilter ||
      categoryName.includes(categoryFilter) ||
      categorySlug === categoryFilter
    return matchesQuery && matchesCategory
  })

  const pageSize = 12
  const totalDocs = filtered.length
  const totalPages = Math.max(1, Math.ceil(totalDocs / pageSize))
  const currentPage = Math.min(
    Math.max(1, Number.parseInt(filters.page ?? '1', 10) || 1),
    totalPages,
  )
  const startIdx = (currentPage - 1) * pageSize
  const pageSlice = filtered.slice(startIdx, startIdx + pageSize)

  const usedImages = new Set<string>()
  const cards = pageSlice.map((article) => {
    const catId =
      typeof article.category === 'object' && article.category
        ? String(article.category.id)
        : article.category !== null && article.category !== undefined
          ? String(article.category)
          : ''
    const catMeta = categoryById.get(catId)
    const catName = catMeta?.name ?? 'PratiGuide'
    const catSlug = catMeta?.slug
    const shortCat = getShortCategoryLabel(catSlug, catName, locale)
    const cover = getCoverForArticle({
      title: article.title,
      slug: article.slug,
      categorySlug: catSlug,
      categoryName: catName,
      locale,
    })
    let img = cover.src
    let alt = cover.alt
    if (usedImages.has(img)) {
      const altPick = getNicheCoverPool(catSlug).find((c) => !usedImages.has(c.src))
      if (altPick) {
        img = altPick.src
        alt = `${altPick.alt} no guia ${String(article.title ?? '')}`
      }
    }
    usedImages.add(img)
    return {
      id: article.id,
      slug: String(article.slug),
      title: String(article.title ?? ''),
      excerpt: String(article.excerpt ?? ''),
      shortCat,
      author: copy.authorTeam,
      date: formatDateByLocale(article.publishedAt ?? article.createdAt, locale, true),
      image: img,
      imageAlt: alt,
    }
  })

  const buildPageHref = (page: number) => {
    const paramsObj = new URLSearchParams()
    if (query) paramsObj.set('q', query)
    if (categoryFilter) paramsObj.set('category', categoryFilter)
    if (page > 1) paramsObj.set('page', String(page))
    const qs = paramsObj.toString()
    return `/${locale}/busca${qs ? `?${qs}` : ''}`
  }

  const readMoreLabel =
    locale === 'en' ? 'Read more' : locale === 'es' ? 'Leer guía' : 'Ler guia'
  const allChipLabel = locale === 'en' ? 'All' : locale === 'es' ? 'Todas' : 'Todas'
  const headingText = query ? `${copy.searchButton}: "${query}"` : copy.allGuides

  return (
    <main className="nxp-inner-page">
      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{headingText}</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.allGuides}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          <div className="nxp-search-panel">
            <form action={`/${locale}/busca`} className="nxp-search-box">
              <input
                name="q"
                defaultValue={query}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchButton}
              />
              {categoryFilter ? <input type="hidden" name="category" value={categoryFilter} /> : null}
              <button type="submit">{copy.searchButton}</button>
            </form>

            <div className="nxp-filter-chips" aria-label={copy.categories}>
              <a
                className={`nxp-filter-chip${!categoryFilter ? ' active' : ''}`}
                href={`/${locale}/busca${query ? `?q=${encodeURIComponent(query)}` : ''}`}
              >
                {allChipLabel}
              </a>
              {categoriesResult.docs
                .filter((c) => Boolean(c.slug && c.name))
                .map((cat) => {
                  const slug = String(cat.slug)
                  const active =
                    categoryFilter === slug.toLowerCase() ||
                    categoryFilter === String(cat.name).toLowerCase()
                  const qs = new URLSearchParams()
                  if (query) qs.set('q', query)
                  qs.set('category', slug)
                  return (
                    <a
                      className={`nxp-filter-chip${active ? ' active' : ''}`}
                      href={`/${locale}/busca?${qs.toString()}`}
                      key={slug}
                    >
                      {getShortCategoryLabel(slug, String(cat.name), locale)}
                    </a>
                  )
                })}
            </div>

            <p className="nxp-search-count">{copy.articleCount(totalDocs)}</p>
          </div>

          {cards.length ? (
            <>
              <div className="nxp-box-grid">
                {cards.map((card) => (
                  <article className="nxp-box-card" key={card.id}>
                    <a className="nxp-box-thumb" href={`/${locale}/${card.slug}`}>
                      <img src={card.image} alt={card.imageAlt} width={520} height={325} />
                    </a>
                    <div className="nxp-box-details">
                      <div className="nxp-box-meta">
                        <span className="nxp-tag-soft">{card.shortCat}</span>
                        <span className="nxp-box-author">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                          {card.author}
                        </span>
                      </div>
                      <h2>
                        <a href={`/${locale}/${card.slug}`}>{card.title}</a>
                      </h2>
                      {card.excerpt ? <p>{card.excerpt}</p> : null}
                      <a className="nxp-btn-primary nxp-box-cta" href={`/${locale}/${card.slug}`}>
                        {readMoreLabel}
                      </a>
                    </div>
                  </article>
                ))}
              </div>

              <PortalPagination
                currentPage={currentPage}
                totalPages={totalPages}
                buildHref={buildPageHref}
                ariaLabel="Paginação da busca"
              />
            </>
          ) : (
            <div className="empty-results">
              <h2>{copy.emptyCategory}</h2>
              <p>{copy.practicalGuideDesc}</p>
            </div>
          )}
        </div>

        <PortalSidebar locale={locale} source="search" />
      </div>
    </main>
  )
}
