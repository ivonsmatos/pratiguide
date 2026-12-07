import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import {
  EDITORIAL_FEATURED_SLUGS,
  formatDateByLocale,
  formatSeoTitle,
  getCoverForArticle,
  getNicheCoverPool,
  getSiteUrl,
  isLocale,
  type Locale,
  uiCopy,
} from '@/lib/site'

export const dynamic = 'force-dynamic'

type Story = {
  title: string
  excerpt: string
  category: string
  categorySlug?: string
  date: string
  image: string
  imageAlt: string
  slug: string
  readingTime: string
}

function dedupeCoversInList(items: Story[], alreadyUsed: Set<string>): Story[] {
  const used = new Set(alreadyUsed)
  return items.map((story) => {
    if (!used.has(story.image)) {
      used.add(story.image)
      return story
    }
    const pool = getNicheCoverPool(story.categorySlug)
    const alternative = pool.find((candidate) => !used.has(candidate.src))
    if (alternative) {
      used.add(alternative.src)
      return {
        ...story,
        image: alternative.src,
        imageAlt: `${alternative.alt} no guia ${story.title}`,
      }
    }
    return story
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(
      locale === 'en'
        ? 'PratiGuide: practical guides with sources and direct answers'
        : locale === 'es'
          ? 'PratiGuide: guías prácticas con fuentes y respuesta directa'
          : 'PratiGuide: guias práticos para você resolver sozinho',
    ),
    description: copy.footerTagline,
    alternates: {
      canonical: `${base}/${locale}`,
      languages: {
        pt: `${base}/pt`,
        en: `${base}/en`,
        es: `${base}/es`,
        'x-default': `${base}/pt`,
      },
    },
  }
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams?: Promise<{ page?: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const safeLocale: Locale = locale
  const copy = uiCopy[safeLocale]
  const resolvedSearch = searchParams ? await searchParams : {}
  const requestedPage = Math.max(1, Number.parseInt(resolvedSearch.page ?? '1', 10) || 1)
  const pageSize = 12
  const payload = await getPayload({ config: configPromise })

  const [featuredResult, catalogResult, categoriesResult] = await Promise.all([
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: {
        and: [
          { _status: { equals: 'published' } },
          { slug: { in: EDITORIAL_FEATURED_SLUGS } },
        ],
      },
      depth: 1,
      limit: 30,
    }),
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: { _status: { equals: 'published' } },
      depth: 1,
      limit: pageSize,
      page: requestedPage,
      sort: '-publishedAt',
    }),
    payload.find({
      collection: 'categories',
      locale: safeLocale,
      limit: 20,
      sort: 'order',
      depth: 0,
    }),
  ])

  const toStory = (article: (typeof catalogResult.docs)[number]): Story => {
    const catObj = typeof article.category === 'object' && article.category ? article.category : null
    const categoryName = catObj ? String(catObj.name ?? 'Homelab') : 'Homelab'
    const categorySlug = catObj?.slug ? String(catObj.slug) : undefined
    const cover = getCoverForArticle({
      title: article.title,
      slug: article.slug,
      categorySlug,
      categoryName,
      locale: safeLocale,
    })
    const heroUrl =
      typeof article.heroImage === 'object' && article.heroImage?.url
        ? String(article.heroImage.url)
        : cover.src
    const heroAlt =
      typeof article.heroImage === 'object' && article.heroImage?.alt
        ? String(article.heroImage.alt)
        : cover.alt
    const dateSource = article.publishedAt ?? article.createdAt
    return {
      title: String(article.title ?? ''),
      excerpt: String(article.excerpt ?? ''),
      category: categoryName,
      categorySlug,
      date: formatDateByLocale(dateSource, safeLocale, true),
      image: heroUrl,
      imageAlt: heroAlt,
      slug: String(article.slug ?? article.id),
      readingTime: String(Math.max(6, Math.ceil(String(article.excerpt ?? '').length / 22))),
    }
  }

  // Order featured editorial guides #1..#18 in calendar order so every single one has a unique cover
  const featuredRank = new Map(EDITORIAL_FEATURED_SLUGS.map((slug, idx) => [slug, idx]))
  const featuredStories = featuredResult.docs
    .filter((a) => Boolean(a.title && a.slug))
    .sort((a, b) => (featuredRank.get(String(a.slug)) ?? 999) - (featuredRank.get(String(b.slug)) ?? 999))
    .map(toStory)

  const pageStoriesRaw = catalogResult.docs
    .filter((article) => Boolean(article.title && article.slug))
    .map(toStory)

  const showcasePool = featuredStories.length >= 17 ? featuredStories : pageStoriesRaw

  const categoryList = categoriesResult.docs
    .filter((cat) => Boolean(cat.slug && cat.name))
    .slice(0, 6)
    .map((cat) => ({
      name: String(cat.name),
      href: `/${safeLocale}/${String(cat.slug)}`,
    }))

  if (!showcasePool.length) {
    return (
      <main className="search-page site-container">
        <header>
          <span className="section-kicker">PratiGuide</span>
          <h1>{copy.tagline}</h1>
          <p className="hub-description">{copy.emptyCategory}</p>
        </header>
      </main>
    )
  }

  // Assign non-overlapping stories across all top showcase bands (all 18 flagship guides, 18 unique covers!)
  const lead = showcasePool[0]
  const secondaryStories = showcasePool.slice(1, 3)
  const sidebarStories = showcasePool.slice(3, 8)
  const trendingStories = showcasePool.slice(8, 12)
  const featureMain = showcasePool[12] ?? lead
  const featureList = showcasePool.slice(13, 18)
  const popularStories = showcasePool.slice(0, 6)

  // Deduplicate covers inside the paginated 12-card editorial grid so no two cards share an image on the same page
  const editorialStories = dedupeCoversInList(pageStoriesRaw, new Set<string>())
  const totalDocs = catalogResult.totalDocs
  const totalPages = Math.max(1, catalogResult.totalPages)
  const currentPage = Math.min(requestedPage, totalPages)
  const rangeStart = totalDocs ? (currentPage - 1) * pageSize + 1 : 0
  const rangeEnd = Math.min(currentPage * pageSize, totalDocs)

  const storyPath = (story: Story) => `/${safeLocale}/${story.slug}`

  return (
    <main className="magazine-page">
      <section className="lead-grid site-container" aria-label={copy.latest}>
        <div className="lead-stack">
          <article className="lead-story">
            <img src={lead.image} alt={lead.imageAlt} width={1600} height={900} />
            <div className="story-shade" />
            <div className="lead-copy">
              <span className="story-category">{lead.category}</span>
              <h1>{lead.title}</h1>
              <p>{lead.excerpt}</p>
              <div className="story-meta">
                <span>{lead.date}</span>
                <span>
                  {lead.readingTime} {copy.minRead}
                </span>
              </div>
              <a className="story-link" href={storyPath(lead)}>
                {copy.readGuide} <span aria-hidden="true">→</span>
              </a>
            </div>
          </article>

          <div className="secondary-stories">
            {secondaryStories.map((story) => (
              <article className="secondary-story" key={story.slug}>
                <img src={story.image} alt={story.imageAlt} width={800} height={450} />
                <div className="story-shade" />
                <div className="secondary-copy">
                  <span className="story-category">{story.category}</span>
                  <h2>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h2>
                  <span>{story.date}</span>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="news-sidebar">
          <div className="section-heading compact">
            <h2>{copy.latest}</h2>
            <a href={`/${safeLocale}/busca`}>{copy.allGuides}</a>
          </div>
          <div className="latest-list">
            {sidebarStories.map((story) => (
              <article className="latest-item" key={`latest-${story.slug}`}>
                <img src={story.image} alt={story.imageAlt} width={90} height={76} />
                <div>
                  <time>{story.date}</time>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                </div>
              </article>
            ))}
          </div>

          <div className="category-box">
            <div className="section-heading compact">
              <h2>{copy.categories}</h2>
            </div>
            <div className="category-grid">
              {categoryList.map((category, index) => (
                <a href={category.href} key={category.href}>
                  <span className={`category-dot dot-${index}`} />
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <section className="section-block site-container">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{copy.trending}</span>
            <h2>{copy.trending}</h2>
          </div>
          <a href={`/${safeLocale}/busca`}>{copy.allGuides} ({totalDocs}) →</a>
        </div>
        <div className="trending-grid">
          {trendingStories.map((story, index) => (
            <article className={`trending-card trend-${index + 1}`} key={`trend-${story.slug}`}>
              <a className="trending-image" href={storyPath(story)}>
                <img src={story.image} alt={story.imageAlt} width={800} height={450} />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </a>
              <div className="trending-copy">
                <span className="story-category text-category">{story.category}</span>
                <h3>
                  <a href={storyPath(story)}>{story.title}</a>
                </h3>
                <p>{story.excerpt}</p>
                <div className="story-meta dark-meta">
                  <span>{story.date}</span>
                  <span>
                    {story.readingTime} {copy.minRead}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="feature-band">
        <div className="site-container feature-layout">
          <div className="feature-main">
            <img
              src={featureMain.image}
              alt={featureMain.imageAlt}
              width={1200}
              height={675}
            />
            <div className="feature-overlay">
              <span className="story-category">{featureMain.category}</span>
              <h2>{featureMain.title}</h2>
              <p>{featureMain.excerpt}</p>
              <a href={storyPath(featureMain)}>{copy.readGuide} →</a>
            </div>
          </div>
          <div className="feature-list">
            <div className="section-heading inverse">
              <h2>{copy.freshGuides}</h2>
            </div>
            {featureList.map((story) => (
              <article key={`feature-${story.slug}`}>
                <img src={story.image} alt={story.imageAlt} width={110} height={86} />
                <div>
                  <span>{story.category}</span>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <time>{story.date}</time>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block site-container editorial-layout" id="catalogo">
        <div>
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                {copy.articleCount(totalDocs)} ({rangeStart} a {rangeEnd})
              </span>
              <h2>{copy.allGuides}</h2>
            </div>
            <a href={`/${safeLocale}/busca`}>{copy.searchButton} →</a>
          </div>
          <div className="editorial-grid">
            {editorialStories.map((story) => (
              <article className="editorial-card" key={`editorial-${story.slug}`}>
                <a className="editorial-image" href={storyPath(story)}>
                  <img src={story.image} alt={story.imageAlt} width={600} height={338} />
                </a>
                <div>
                  <div className="editorial-meta">
                    <span>{story.category}</span>
                    <time>{story.date}</time>
                  </div>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <p>{story.excerpt}</p>
                </div>
              </article>
            ))}
          </div>

          <nav className="pagination-bar" aria-label="Paginação de artigos">
            {currentPage > 1 ? (
              <a className="pagination-btn" href={`/${safeLocale}?page=${currentPage - 1}#catalogo`}>
                ← {safeLocale === 'en' ? 'Previous' : safeLocale === 'es' ? 'Anterior' : 'Anterior'}
              </a>
            ) : (
              <span className="pagination-btn disabled">
                ← {safeLocale === 'en' ? 'Previous' : safeLocale === 'es' ? 'Anterior' : 'Anterior'}
              </span>
            )}
            <span className="pagination-info">
              {safeLocale === 'en'
                ? `Page ${currentPage} of ${totalPages}`
                : safeLocale === 'es'
                  ? `Página ${currentPage} de ${totalPages}`
                  : `Página ${currentPage} de ${totalPages}`}
            </span>
            {currentPage < totalPages ? (
              <a className="pagination-btn" href={`/${safeLocale}?page=${currentPage + 1}#catalogo`}>
                {safeLocale === 'en' ? 'Next' : safeLocale === 'es' ? 'Siguiente' : 'Próxima'} →
              </a>
            ) : (
              <span className="pagination-btn disabled">
                {safeLocale === 'en' ? 'Next' : safeLocale === 'es' ? 'Siguiente' : 'Próxima'} →
              </span>
            )}
            <a className="pagination-all" href={`/${safeLocale}/busca`}>
              {copy.allGuides} ({totalDocs}) →
            </a>
          </nav>
        </div>

        <aside className="editorial-sidebar">
          <div className="newsletter-card">
            <span>{copy.newsletter}</span>
            <h2>{copy.newsletterHero}</h2>
            <p>{copy.newsletterSub}</p>
            <form action="/api/newsletter" method="post">
              <input name="locale" type="hidden" value={safeLocale} />
              <input name="source" type="hidden" value="homepage" />
              <input name="company" type="text" className="sr-only" tabIndex={-1} autoComplete="off" />
              <label className="sr-only" htmlFor="newsletter-email">
                Email
              </label>
              <input
                id="newsletter-email"
                name="email"
                type="email"
                placeholder={copy.newsletterInputPlaceholder}
                required
              />
              <button type="submit">{copy.newsletterSubmit}</button>
            </form>
          </div>

          <div className="popular-widget">
            <div className="tab-title">
              <span>{copy.popular}</span>
              <span>{copy.recent}</span>
            </div>
            {popularStories.map((story, index) => (
              <article key={`popular-${story.slug}`}>
                <span>{index + 1}</span>
                <div>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <time>
                    {story.date} • {story.readingTime} {copy.minRead}
                  </time>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </section>
    </main>
  )
}
