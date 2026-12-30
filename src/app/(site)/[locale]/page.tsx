import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload, type Where } from 'payload'
import { AdSlot } from '@/components/AdSlot'
import { PortalPagination } from '@/components/PortalPagination'
import { PortalTabsWidget } from '@/components/PortalTabsWidget'
import { getActiveAdsForPositions } from '@/lib/ads'
import {
  EDITORIAL_FEATURED_SLUGS,
  formatDateByLocale,
  formatSeoTitle,
  getCategoryTagClass,
  getCoverForArticle,
  getNicheCoverPool,
  getShortCategoryLabel,
  getSiteUrl,
  isLocale,
  type Locale,
  uiCopy,
} from '@/lib/site'

export const revalidate = 300

type Story = {
  title: string
  excerpt: string
  category: string
  shortCategory: string
  categorySlug?: string
  tagClass: string
  date: string
  author: string
  image: string
  imageAlt: string
  slug: string
  readingTime: string
}

function dedupeCoversInList(items: Story[], alreadyUsed: Set<string> = new Set()): Story[] {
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

const ClockIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </svg>
)

const UserIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams?: Promise<{ page?: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const resolvedSearch = searchParams ? await searchParams : {}
  const pageNum = Math.max(1, Number.parseInt(resolvedSearch.page ?? '1', 10) || 1)
  const pageQuery = pageNum > 1 ? `?page=${pageNum}` : ''
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  const baseTitle =
    locale === 'en'
      ? 'PratiGuide: practical guides with sources and direct answers'
      : locale === 'es'
        ? 'PratiGuide: guías prácticas con fuentes y respuesta directa'
        : 'PratiGuide: guias práticos para você resolver sozinho'
  return {
    title: formatSeoTitle(pageNum > 1 ? `${baseTitle} (${pageNum})` : baseTitle),
    description: copy.footerTagline,
    alternates: {
      canonical: `${base}/${locale}${pageQuery}`,
      languages: {
        pt: `${base}/pt${pageQuery}`,
        en: `${base}/en${pageQuery}`,
        es: `${base}/es${pageQuery}`,
        'x-default': `${base}/pt${pageQuery}`,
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

  const publishedInLocaleWhere: Where =
    safeLocale === 'pt'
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
                { originLocale: { equals: safeLocale } },
              ],
            },
          ],
        }

  const cardSelect = {
    title: true,
    slug: true,
    excerpt: true,
    category: true,
    publishedAt: true,
    createdAt: true,
  } as const

  const [featuredResult, catalogResult, recentExtrasResult, categoriesResult, activeCatArticlesRes, glossaryCount, toolsCountRes, homeAds] = await Promise.all([
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: {
        and: [
          { _status: { equals: 'published' } },
          { slug: { in: EDITORIAL_FEATURED_SLUGS.slice(0, 30) } },
        ],
      },
      depth: 0,
      limit: 30,
      select: cardSelect,
    }),
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: publishedInLocaleWhere,
      depth: 0,
      limit: pageSize,
      page: requestedPage,
      sort: '-publishedAt',
      select: cardSelect,
    }),
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: publishedInLocaleWhere,
      depth: 0,
      limit: 72,
      sort: '-publishedAt',
      select: cardSelect,
    }),
    payload.find({
      collection: 'categories',
      locale: safeLocale,
      limit: 100,
      pagination: false,
      sort: 'order',
      depth: 0,
      select: {
        name: true,
        slug: true,
        order: true,
        isSeries: true,
      },
    }),
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: publishedInLocaleWhere,
      depth: 0,
      limit: 2000,
      pagination: false,
      select: {
        category: true,
        title: true,
        slug: true,
      },
    }),
    payload.count({
      collection: 'glossary',
    }),
    payload.count({
      collection: 'tools',
      where: { _status: { equals: 'published' } },
    }),
    getActiveAdsForPositions(safeLocale, [
      'home-top',
      'home-mid-1',
      'sidebar-top',
      'home-mid-2',
      'home-bottom',
    ]),
  ])

  const publishedCatIds = new Set<string>()
  for (const art of activeCatArticlesRes.docs) {
    if (!art.title || !art.slug) continue
    const cid = typeof art.category === 'object' && art.category ? art.category.id : art.category
    if (cid !== null && cid !== undefined) publishedCatIds.add(String(cid))
  }

  const activeCategories = categoriesResult.docs.filter(
    (c) => Boolean(c.slug && c.name) && publishedCatIds.has(String(c.id)),
  )
  const totalToolsCount = toolsCountRes.totalDocs + 2
  const totalCategoriesCount = activeCategories.length
  const newsletterFreqLabel = safeLocale === 'en' ? '1x/wk' : '1x/sem'

  const categoryById = new Map(
    categoriesResult.docs.map((cat) => [
      String(cat.id),
      { name: String(cat.name ?? 'Homelab'), slug: cat.slug ? String(cat.slug) : undefined },
    ]),
  )

  const toStory = (article: (typeof catalogResult.docs)[number]): Story => {
    const catId =
      typeof article.category === 'object' && article.category
        ? String(article.category.id)
        : article.category !== null && article.category !== undefined
          ? String(article.category)
          : ''
    const catMeta = categoryById.get(catId)
    const categoryName = catMeta?.name ?? 'Homelab'
    const categorySlug = catMeta?.slug
    const cover = getCoverForArticle({
      title: article.title,
      slug: article.slug,
      categorySlug,
      categoryName,
      locale: safeLocale,
    })
    const dateSource = article.publishedAt ?? article.createdAt
    return {
      title: String(article.title ?? ''),
      excerpt: String(article.excerpt ?? ''),
      category: categoryName,
      shortCategory: getShortCategoryLabel(categorySlug, categoryName, safeLocale),
      categorySlug,
      tagClass: getCategoryTagClass(categorySlug),
      date: formatDateByLocale(dateSource, safeLocale, true),
      author: copy.authorTeam,
      image: cover.src,
      imageAlt: cover.alt,
      slug: String(article.slug ?? article.id),
      readingTime: String(Math.max(6, Math.ceil(String(article.excerpt ?? '').length / 22))),
    }
  }

  const featuredRank = new Map(EDITORIAL_FEATURED_SLUGS.map((slug, idx) => [slug, idx]))
  const featuredStories = featuredResult.docs
    .filter((a) => Boolean(a.title && a.slug))
    .sort((a, b) => (featuredRank.get(String(a.slug)) ?? 999) - (featuredRank.get(String(b.slug)) ?? 999))
    .map(toStory)

  const recentStoriesAll = recentExtrasResult.docs
    .filter((a) => Boolean(a.title && a.slug))
    .map(toStory)

  const pageStoriesRaw = catalogResult.docs
    .filter((article) => Boolean(article.title && article.slug))
    .map(toStory)

  const showcasePool = featuredStories.length >= 18 ? featuredStories : recentStoriesAll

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

  const categoryTiles = activeCategories
    .filter((cat) => !cat.isSeries)
    .slice(0, 6)
    .map((cat) => {
      const slug = String(cat.slug)
      const pool = getNicheCoverPool(slug)
      return {
        slug,
        name: String(cat.name),
        shortName: getShortCategoryLabel(slug, String(cat.name), safeLocale),
        href: `/${safeLocale}/${slug}`,
        image: pool[0].src,
        tagClass: getCategoryTagClass(slug),
      }
    })

  const seriesCategoryLinks = activeCategories
    .filter((cat) => Boolean(cat.isSeries))
    .map((cat) => {
      const slug = String(cat.slug)
      return {
        slug,
        name: String(cat.name),
        shortName: getShortCategoryLabel(slug, String(cat.name), safeLocale),
        href: `/${safeLocale}/${slug}`,
      }
    })

  // Section 1: Hero 3-col ALWAYS shows the 9 most recent published posts (1 lead + 2 sub + 6 latest list)
  const heroRecentPool = dedupeCoversInList(recentStoriesAll.slice(0, 9))
  const lead = heroRecentPool[0] ?? showcasePool[0]
  const secondaryStories = heroRecentPool.slice(1, 3)
  const heroLatestList = heroRecentPool.slice(3, 9)

  // Section 2: 4-column sky band (editorial highlights / pillars)
  const bandCol1Overlay = showcasePool.slice(0, 3)
  const bandCol2List = showcasePool.slice(3, 8)
  const bandCol3Feature = showcasePool[8] ?? showcasePool[0]

  // Section 3: 3-column category stacks (fresh recent articles grouped by 3 niches) + tabbed sidebar
  // Balance column heights cleanly when the A3 sidebar ad is active (avoid whitespace under columns 1-3)
  const hasHomeSidebarAd = Boolean(homeAds['sidebar-top'])
  const catStackItemCount = hasHomeSidebarAd ? 5 : 4
  const tabWidgetItemCount = hasHomeSidebarAd ? 3 : 5
  const pickByCat = (slug: string, count: number) =>
    dedupeCoversInList(recentStoriesAll.filter((s) => s.categorySlug === slug).slice(0, count))
  const catStackCols = [
    { slug: 'homelab-self-hosting-nas', items: pickByCat('homelab-self-hosting-nas', catStackItemCount) },
    { slug: 'automacao-residencial-local-sem-nuvem', items: pickByCat('automacao-residencial-local-sem-nuvem', catStackItemCount) },
    { slug: 'seguranca-digital-pratica', items: pickByCat('seguranca-digital-pratica', catStackItemCount) },
  ]
  const tabWidgetRecent = dedupeCoversInList(recentStoriesAll.slice(0, tabWidgetItemCount))
  const tabWidgetPopular = dedupeCoversInList(showcasePool.slice(0, tabWidgetItemCount))

  // Section 4: Dark Navy 2x2 showcase + Blue Newsletter Card
  const darkGridStories = dedupeCoversInList([
    ...pickByCat('genealogia-historia-da-familia', 1),
    ...pickByCat('reparo-domestico-manutencao-da-casa', 1),
    ...pickByCat('meliponicultura-abelhas-sem-ferrao', 1),
    ...pickByCat('homelab-self-hosting-nas', 2).slice(1, 2),
  ]).slice(0, 4)

  // Section 5: 4-column Portrait Overlay Cards with semantic category pills
  const portraitStories = dedupeCoversInList(recentStoriesAll.slice(12, 24)).slice(0, 4)
  const editorialPicksHeading =
    safeLocale === 'en' ? "Editor's Picks" : safeLocale === 'es' ? 'Selección editorial' : 'Seleção editorial'

  // Section 6: Full Paginated Catalog Grid (12 cards per page across all 300 guides, 0 duplicate images per page!)
  const editorialStories = dedupeCoversInList(pageStoriesRaw, new Set<string>())
  const totalDocs = catalogResult.totalDocs
  const totalPages = Math.max(1, catalogResult.totalPages)
  const currentPage = Math.min(requestedPage, totalPages)
  const rangeStart = totalDocs ? (currentPage - 1) * pageSize + 1 : 0
  const rangeEnd = Math.min(currentPage * pageSize, totalDocs)

  const storyPath = (story: Story) => `/${safeLocale}/${story.slug}`
  const baseUrl = getSiteUrl()
  const homeJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'PratiGuide',
      alternateName: 'PratiGuide.com',
      url: `${baseUrl}/${safeLocale}`,
      inLanguage: safeLocale === 'pt' ? 'pt-BR' : safeLocale,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/${safeLocale}/busca?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'PratiGuide',
      url: baseUrl,
      logo: `${baseUrl}/icon.svg`,
    },
  ]

  return (
    <main className="nxp-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* A1: Home Top Leaderboard (invisible when empty) */}
      {homeAds['home-top'] ? (
        <div className="site-container nxp-home-ad-band">
          <AdSlot ad={homeAds['home-top']} locale={safeLocale} variant="leaderboard" />
        </div>
      ) : null}

      {/* SECTION 1: NextPage Home v2 3-Column Editorial Hero Grid (50% | 25% | 25%) */}
      <section className="nxp-section nxp-hero-section">
        <div className="site-container nxp-hero-grid">
          {/* Col 1 (50%): Large Overlay Lead + 2 Small Overlay Sub-cards */}
          <div className="nxp-hero-main">
            <article className="nxp-overlay-card nxp-overlay-lead">
              <a className="nxp-overlay-link" href={storyPath(lead)}>
                <img src={lead.image} alt={lead.imageAlt} width={1600} height={900} />
                <span className={`nxp-tag ${lead.tagClass}`}>{lead.shortCategory}</span>
                <div className="nxp-overlay-body">
                  <div className="nxp-meta nxp-meta-light">
                    <span>
                      <ClockIcon /> {lead.date}
                    </span>
                    <span>
                      <UserIcon /> {lead.author}
                    </span>
                  </div>
                  <h1>{lead.title}</h1>
                </div>
              </a>
            </article>

            <div className="nxp-hero-subgrid">
              {secondaryStories.map((story) => (
                <article className="nxp-overlay-card nxp-overlay-sub" key={story.slug}>
                  <a className="nxp-overlay-link" href={storyPath(story)}>
                    <img src={story.image} alt={story.imageAlt} width={800} height={450} />
                    <span className={`nxp-tag ${story.tagClass}`}>{story.shortCategory}</span>
                    <div className="nxp-overlay-body">
                      <div className="nxp-meta nxp-meta-light">
                        <span>
                          <ClockIcon /> {story.date}
                        </span>
                      </div>
                      <h2>{story.title}</h2>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </div>

          {/* Col 2 (25%): Latest News Compact Horizontal List */}
          <div className="nxp-hero-latest">
            <div className="nxp-widget-head">
              <h2>{copy.latest}</h2>
              <a href={`/${safeLocale}/busca`}>{copy.allGuides}</a>
            </div>
            <div className="nxp-compact-list">
              {heroLatestList.map((story) => (
                <article className="nxp-compact-item" key={`hero-latest-${story.slug}`}>
                  <a className="nxp-compact-thumb" href={storyPath(story)}>
                    <img src={story.image} alt={story.imageAlt} width={120} height={84} />
                  </a>
                  <div className="nxp-compact-copy">
                    <div className="nxp-meta">
                      <span>
                        <ClockIcon /> {story.date}
                      </span>
                    </div>
                    <h3>
                      <a href={storyPath(story)}>{story.title}</a>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Col 3 (25%): 2x3 Category Photo Tiles + 11 Series Chips + Tools Promo */}
          <aside className="nxp-hero-cats">
            <div className="nxp-widget-head">
              <h2>{copy.categories}</h2>
              <a href={`/${safeLocale}/categorias`}>
                {safeLocale === 'en' ? 'View all' : 'Ver todas'} ({totalCategoriesCount})
              </a>
            </div>
            <div className="nxp-cat-tiles">
              {categoryTiles.map((tile) => (
                <a className="nxp-cat-tile" href={tile.href} key={tile.slug}>
                  <img src={tile.image} alt={tile.name} width={280} height={180} />
                  <span className="nxp-cat-pill">{tile.shortName}</span>
                </a>
              ))}
            </div>
            {seriesCategoryLinks.length > 0 ? (
              <div className="nxp-filter-chips" style={{ marginTop: 12, marginBottom: 14 }}>
                {seriesCategoryLinks.map((series) => (
                  <a className="nxp-filter-chip" href={series.href} key={`home-series-${series.slug}`}>
                    {series.shortName}
                  </a>
                ))}
              </div>
            ) : null}

            <a className="nxp-side-promo" href={`/${safeLocale}/ferramentas`}>
              <span className="nxp-tag tag-blue">{copy.tools}</span>
              <h3>
                {safeLocale === 'en'
                  ? 'Free practical calculators & checklists'
                  : safeLocale === 'es'
                    ? 'Calculadoras y checklists gratuitos'
                    : 'Calculadoras e checklists gratuitos'}
              </h3>
              <p>
                {safeLocale === 'en'
                  ? 'NAS/RAID sizing, Zigbee device matrix, and family security checklist.'
                  : safeLocale === 'es'
                    ? 'NAS/RAID, comparador Zigbee y checklist de seguridad familiar.'
                    : 'Dimensione NAS/RAID, compare sensores Zigbee e gere seu checklist de segurança.'}
              </p>
              <span className="nxp-side-promo-cta">{copy.readGuide} →</span>
            </a>
          </aside>
        </div>
      </section>

      {/* SECTION 2: 4-Column Light Sky Band (.bg-sky #f7fbff) */}
      <section className="nxp-section nxp-bg-sky">
        <div className="site-container nxp-four-col">
          {/* Col 1: 3 Stacked Small Overlay Cards */}
          <div>
            <div className="nxp-widget-head">
              <h2>{copy.trending}</h2>
            </div>
            <div className="nxp-mini-overlay-stack">
              {bandCol1Overlay.map((story) => (
                <article className="nxp-overlay-card nxp-overlay-mini" key={`mini-${story.slug}`}>
                  <a className="nxp-overlay-link" href={storyPath(story)}>
                    <img src={story.image} alt={story.imageAlt} width={480} height={270} />
                    <div className="nxp-overlay-body">
                      <div className="nxp-meta nxp-meta-light">
                        <span>
                          <ClockIcon /> {story.date}
                        </span>
                      </div>
                      <h3>{story.title}</h3>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </div>

          {/* Col 2: 5 Compact List Items */}
          <div>
            <div className="nxp-widget-head">
              <h2>{copy.freshGuides}</h2>
            </div>
            <div className="nxp-compact-list">
              {bandCol2List.map((story) => (
                <article className="nxp-compact-item" key={`band-list-${story.slug}`}>
                  <a className="nxp-compact-thumb" href={storyPath(story)}>
                    <img src={story.image} alt={story.imageAlt} width={110} height={78} />
                  </a>
                  <div className="nxp-compact-copy">
                    <div className="nxp-meta">
                      <span>
                        <ClockIcon /> {story.date}
                      </span>
                    </div>
                    <h3>
                      <a href={storyPath(story)}>{story.title}</a>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Col 3: Single Featured Vertical Story Card */}
          <div>
            <div className="nxp-widget-head">
              <h2>{safeLocale === 'en' ? "What's new" : safeLocale === 'es' ? 'Destacado' : 'Guia em foco'}</h2>
            </div>
            <article className="nxp-vertical-card">
              <a className="nxp-vertical-thumb" href={storyPath(bandCol3Feature)}>
                <img src={bandCol3Feature.image} alt={bandCol3Feature.imageAlt} width={600} height={380} />
              </a>
              <div className="nxp-vertical-meta">
                <span className={`nxp-tag nxp-tag-inline ${bandCol3Feature.tagClass}`}>
                  {bandCol3Feature.shortCategory}
                </span>
                <span className="nxp-meta-item">
                  <ClockIcon /> {bandCol3Feature.date}
                </span>
              </div>
              <h3>
                <a href={storyPath(bandCol3Feature)}>{bandCol3Feature.title}</a>
              </h3>
              <p>{bandCol3Feature.excerpt}</p>
            </article>
          </div>

          {/* Col 4: Directory Counters (matching NextPage Join With Us rows) */}
          <div>
            <div className="nxp-widget-head">
              <h2>{copy.explore}</h2>
            </div>
            <ul className="nxp-directory-list">
              <li>
                <a href={`/${safeLocale}/busca`}>
                  <span className="nxp-dir-icon dir-blue">G</span>
                  <div>
                    <strong>{totalDocs}</strong>
                    <span>{copy.allGuides}</span>
                  </div>
                  <span className="nxp-dir-plus">+</span>
                </a>
              </li>
              <li>
                <a href={`/${safeLocale}/glossario`}>
                  <span className="nxp-dir-icon dir-cyan">T</span>
                  <div>
                    <strong>{glossaryCount.totalDocs}</strong>
                    <span>{copy.glossary}</span>
                  </div>
                  <span className="nxp-dir-plus">+</span>
                </a>
              </li>
              <li>
                <a href={`/${safeLocale}/ferramentas`}>
                  <span className="nxp-dir-icon dir-purple">F</span>
                  <div>
                    <strong>{totalToolsCount}</strong>
                    <span>{copy.tools}</span>
                  </div>
                  <span className="nxp-dir-plus">+</span>
                </a>
              </li>
              <li>
                <a href={`/${safeLocale}/categorias`}>
                  <span className="nxp-dir-icon dir-orange">C</span>
                  <div>
                    <strong>{totalCategoriesCount}</strong>
                    <span>{copy.categories}</span>
                  </div>
                  <span className="nxp-dir-plus">+</span>
                </a>
              </li>
              <li>
                <a href={`/${safeLocale}/newsletter`}>
                  <span className="nxp-dir-icon dir-green">N</span>
                  <div>
                    <strong>{newsletterFreqLabel}</strong>
                    <span>{copy.newsletter}</span>
                  </div>
                  <span className="nxp-dir-plus">+</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* A2: Home Mid 1 Leaderboard (invisible when empty) */}
      {homeAds['home-mid-1'] ? (
        <div className="site-container nxp-home-ad-band">
          <AdSlot ad={homeAds['home-mid-1']} locale={safeLocale} variant="leaderboard" />
        </div>
      ) : null}

      {/* SECTION 3: 3-Column Category Feature Stacks + Tabbed Sidebar Widget (#ffffff) */}
      <section className="nxp-section">
        <div className="site-container nxp-four-col">
          {catStackCols.map((col) => {
            const top = col.items[0]
            if (!top) return null
            return (
              <div key={col.slug}>
                <article className="nxp-overlay-card nxp-overlay-stack-top">
                  <a className="nxp-overlay-link" href={storyPath(top)}>
                    <img src={top.image} alt={top.imageAlt} width={480} height={310} />
                    <span className={`nxp-tag ${top.tagClass}`}>{top.shortCategory}</span>
                    <div className="nxp-overlay-body">
                      <div className="nxp-meta nxp-meta-light">
                        <span>
                          <ClockIcon /> {top.date}
                        </span>
                      </div>
                      <h3>{top.title}</h3>
                    </div>
                  </a>
                </article>
                <div className="nxp-compact-list nxp-stack-sublist">
                  {col.items.slice(1, catStackItemCount).map((story) => (
                    <article className="nxp-compact-item" key={`stack-${story.slug}`}>
                      <a className="nxp-compact-thumb" href={storyPath(story)}>
                        <img src={story.image} alt={story.imageAlt} width={100} height={74} />
                      </a>
                      <div className="nxp-compact-copy">
                        <div className="nxp-meta">
                          <span>
                            <ClockIcon /> {story.date}
                          </span>
                        </div>
                        <h3>
                          <a href={storyPath(story)}>{story.title}</a>
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )
          })}

          {/* 4th Column: Interactive Tabbed Recent / Popular Widget */}
          <aside>
            <PortalTabsWidget
              recentLabel={copy.recent}
              popularLabel={copy.popular}
              recentItems={tabWidgetRecent.map((story) => ({
                slug: story.slug,
                title: story.title,
                date: story.date,
                image: story.image,
                imageAlt: story.imageAlt,
                href: storyPath(story),
              }))}
              popularItems={tabWidgetPopular.map((story) => ({
                slug: story.slug,
                title: story.title,
                date: story.date,
                image: story.image,
                imageAlt: story.imageAlt,
                href: storyPath(story),
              }))}
            />
            {/* A3: Home Sidebar Rectangle below Popular/Recent (invisible when empty) */}
            {homeAds['sidebar-top'] ? (
              <div style={{ marginTop: 24 }}>
                <AdSlot ad={homeAds['sidebar-top']} locale={safeLocale} variant="sidebar-rect" />
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      {/* SECTION 4: Dark Navy 2x2 Showcase + Signature Blue Newsletter Card (#102950) */}
      <section className="nxp-section nxp-bg-dark">
        <div className="site-container nxp-dark-layout">
          <div className="nxp-dark-grid">
            {darkGridStories.map((story) => (
              <article className="nxp-dark-card" key={`dark-${story.slug}`}>
                <a className="nxp-dark-thumb" href={storyPath(story)}>
                  <img src={story.image} alt={story.imageAlt} width={320} height={220} />
                </a>
                <div className="nxp-dark-copy">
                  <div className="nxp-vertical-meta">
                    <span className={`nxp-tag nxp-tag-inline ${story.tagClass}`}>{story.shortCategory}</span>
                    <span className="nxp-meta-item nxp-meta-light">
                      <ClockIcon /> {story.date}
                    </span>
                  </div>
                  <h3>
                    <a href={storyPath(story)}>{story.title}</a>
                  </h3>
                  <p>{story.excerpt}</p>
                </div>
              </article>
            ))}
          </div>

          <aside className="nxp-newsletter-card">
            <h2>{copy.newsletter}</h2>
            <p>{copy.newsletterDesc}</p>
            <form action="/api/newsletter" method="post">
              <input name="locale" type="hidden" value={safeLocale} />
              <input name="source" type="hidden" value="homepage" />
              <input name="company" type="text" className="sr-only" tabIndex={-1} autoComplete="off" />
              <label className="sr-only" htmlFor="home-newsletter-email">
                Email
              </label>
              <input
                id="home-newsletter-email"
                name="email"
                type="email"
                placeholder={copy.newsletterInputPlaceholder}
                required
              />
              <button type="submit">{copy.newsletterSubmit}</button>
            </form>
          </aside>
        </div>
      </section>

      {/* A6: Home Mid 2 Leaderboard (invisible when empty) */}
      {homeAds['home-mid-2'] ? (
        <div className="site-container nxp-home-ad-band">
          <AdSlot ad={homeAds['home-mid-2']} locale={safeLocale} variant="leaderboard" />
        </div>
      ) : null}

      {/* SECTION 5: 4-Column Portrait Overlay Strip with Semantic Category Pills (#ffffff) */}
      <section className="nxp-section">
        <div className="site-container">
          <div className="nxp-section-bar">
            <h2>{editorialPicksHeading}</h2>
            <a href={`/${safeLocale}/busca`}>{copy.allGuides} ({totalDocs}) →</a>
          </div>
          <div className="nxp-four-col">
            {portraitStories.map((story) => (
              <article className="nxp-overlay-card nxp-overlay-portrait" key={`portrait-${story.slug}`}>
                <a className="nxp-overlay-link" href={storyPath(story)}>
                  <img src={story.image} alt={story.imageAlt} width={440} height={520} />
                  <span className={`nxp-tag ${story.tagClass}`}>
                    {story.shortCategory}
                  </span>
                  <div className="nxp-overlay-body">
                    <div className="nxp-meta nxp-meta-light">
                      <span>
                        <ClockIcon /> {story.date}
                      </span>
                      <span>
                        <UserIcon /> {story.author}
                      </span>
                    </div>
                    <h3>{story.title}</h3>
                  </div>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* A7: Home Bottom Leaderboard (invisible when empty) */}
      {homeAds['home-bottom'] ? (
        <div className="site-container nxp-home-ad-band">
          <AdSlot ad={homeAds['home-bottom']} locale={safeLocale} variant="leaderboard" />
        </div>
      ) : null}

      {/* SECTION 6: Full Paginated Catalog Grid across all 300 Guides (#f7fbff) */}
      <section className="nxp-section nxp-bg-sky" id="catalogo">
        <div className="site-container">
          <div className="nxp-section-bar">
            <div>
              <h2>{copy.allGuides}</h2>
              <span className="nxp-section-sub">
                {copy.articleCount(totalDocs)} ({rangeStart} a {rangeEnd})
              </span>
            </div>
            <a href={`/${safeLocale}/busca`}>{copy.searchButton} →</a>
          </div>

          <div className="nxp-card-grid-3">
            {editorialStories.map((story, idx) => (
              <article className="nxp-post-card" key={`catalog-${story.slug}`}>
                <a className="nxp-post-card-thumb" href={storyPath(story)}>
                  <img src={story.image} alt={story.imageAlt} width={600} height={380} />
                  <span className={`nxp-tag ${getCategoryTagClass(story.categorySlug, idx)}`}>
                    {story.shortCategory}
                  </span>
                </a>
                <div className="nxp-meta">
                  <span>
                    <ClockIcon /> {story.date}
                  </span>
                  <span>
                    <UserIcon /> {story.author}
                  </span>
                </div>
                <h3>
                  <a href={storyPath(story)}>{story.title}</a>
                </h3>
                <p>{story.excerpt}</p>
              </article>
            ))}
          </div>

          <PortalPagination
            currentPage={currentPage}
            totalPages={totalPages}
            buildHref={(p) => `/${safeLocale}?page=${p}#catalogo`}
            ariaLabel="Paginação de artigos"
          />
        </div>
      </section>
    </main>
  )
}
