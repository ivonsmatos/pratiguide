import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import { AdSlot } from '@/components/AdSlot'
import { PortalTabsWidget, type TabPostItem } from '@/components/PortalTabsWidget'
import { getActiveAdsForPositions } from '@/lib/ads'
import {
  EDITORIAL_FEATURED_SLUGS,
  formatDateByLocale,
  getCoverForArticle,
  getNicheCoverPool,
  getShortCategoryLabel,
  type Locale,
  uiCopy,
} from '@/lib/site'

type Props = {
  locale: Locale
  source: string
  excludeArticleId?: string | number
  excludeHeroImage?: string
  highlightCategoryId?: string | number
  highlightCategoryName?: string
  highlightCategoryHref?: string
  compact?: boolean
  hideToolsPromo?: boolean
  hideNewsletter?: boolean
}

function dedupeImages<T extends { image: string; imageAlt: string; categorySlug?: string; title: string }>(
  list: T[],
  excludeImage?: string,
): T[] {
  const used = new Set<string>(excludeImage ? [excludeImage] : [])
  return list.map((item) => {
    if (!used.has(item.image)) {
      used.add(item.image)
      return item
    }
    const pool = getNicheCoverPool(item.categorySlug)
    const alt = pool.find((c) => !used.has(c.src))
    if (alt) {
      used.add(alt.src)
      return { ...item, image: alt.src, imageAlt: `${alt.alt} no guia ${item.title}` }
    }
    return item
  })
}

export async function PortalSidebar({
  locale,
  source,
  excludeArticleId,
  excludeHeroImage,
  highlightCategoryId,
  highlightCategoryName,
  highlightCategoryHref,
  compact = false,
  hideToolsPromo = false,
  hideNewsletter = false,
}: Props) {
  const copy = uiCopy[locale]
  const payload = await getPayload({ config: configPromise })

  const localizedGuard: Where[] = [
    {
      or: [
        { localOnly: { not_equals: true } },
        { originLocale: { equals: locale } },
      ],
    },
    ...(locale === 'pt' ? [] : [{ title: { exists: true } }, { slug: { exists: true } }]),
  ]

  const sidebarSelect = {
    title: true,
    slug: true,
    category: true,
    publishedAt: true,
    createdAt: true,
  } as const

  const [categoriesRes, recentRes, featuredRes, highlightRes, sidebarAds] = await Promise.all([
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
        isSeries: true,
      },
    }),
    payload.find({
      collection: 'articles',
      locale,
      where: {
        and: [
          { _status: { equals: 'published' } },
          ...localizedGuard,
          ...(excludeArticleId ? [{ id: { not_equals: excludeArticleId } }] : []),
        ],
      },
      depth: 0,
      limit: 8,
      sort: '-publishedAt',
      select: sidebarSelect,
    }),
    payload.find({
      collection: 'articles',
      locale,
      where: {
        and: [
          { _status: { equals: 'published' } },
          ...localizedGuard,
          ...(locale === 'pt' ? [{ slug: { in: EDITORIAL_FEATURED_SLUGS.slice(0, 12) } }] : []),
          ...(excludeArticleId ? [{ id: { not_equals: excludeArticleId } }] : []),
        ],
      },
      depth: 0,
      limit: 12,
      sort: '-publishedAt',
      select: sidebarSelect,
    }),
    highlightCategoryId
      ? payload.find({
          collection: 'articles',
          locale,
          where: {
            and: [
              { category: { equals: highlightCategoryId } },
              { _status: { equals: 'published' } },
              ...localizedGuard,
              ...(excludeArticleId ? [{ id: { not_equals: excludeArticleId } }] : []),
            ],
          },
          depth: 0,
          limit: 12,
          sort: '-publishedAt',
          select: sidebarSelect,
        })
      : Promise.resolve({ docs: [] }),
    getActiveAdsForPositions(locale, ['sidebar-top', 'sidebar-bottom']),
  ])

  const categoryById = new Map(
    categoriesRes.docs.map((c) => [
      String(c.id),
      { name: String(c.name ?? 'PratiGuide'), slug: c.slug ? String(c.slug) : undefined },
    ]),
  )

  const mapDoc = (doc: (typeof recentRes.docs)[number]) => {
    const catId =
      typeof doc.category === 'object' && doc.category
        ? String(doc.category.id)
        : doc.category !== null && doc.category !== undefined
          ? String(doc.category)
          : ''
    const cMeta = categoryById.get(catId)
    const cSlug = cMeta?.slug
    const cName = cMeta?.name ?? 'PratiGuide'
    const cover = getCoverForArticle({
      title: doc.title,
      slug: doc.slug,
      categorySlug: cSlug,
      categoryName: cName,
      locale,
    })
    return {
      slug: String(doc.slug ?? doc.id),
      title: String(doc.title ?? ''),
      categorySlug: cSlug,
      date: formatDateByLocale(doc.publishedAt ?? doc.createdAt, locale, true),
      image: cover.src,
      imageAlt: cover.alt,
      href: `/${locale}/${String(doc.slug ?? doc.id)}`,
    }
  }

  const categoryTiles = categoriesRes.docs
    .filter((c) => Boolean(c.slug && c.name) && !c.isSeries)
    .slice(0, 6)
    .map((c) => {
      const slug = String(c.slug)
      const pool = getNicheCoverPool(slug)
      return {
        slug,
        name: String(c.name),
        shortName: getShortCategoryLabel(slug, String(c.name), locale),
        href: `/${locale}/${slug}`,
        image: pool[0].src,
      }
    })

  const seriesLinks = categoriesRes.docs
    .filter((c) => Boolean(c.slug && c.name) && Boolean(c.isSeries))
    .map((c) => {
      const slug = String(c.slug)
      return {
        slug,
        name: String(c.name),
        shortName: getShortCategoryLabel(slug, String(c.name), locale),
        href: `/${locale}/${slug}`,
      }
    })

  const featuredRank = new Map(EDITORIAL_FEATURED_SLUGS.map((slug, idx) => [slug, idx]))
  const featuredMapped = featuredRes.docs
    .filter((d) => Boolean(d.title && d.slug))
    .sort((a, b) => (featuredRank.get(String(a.slug)) ?? 999) - (featuredRank.get(String(b.slug)) ?? 999))
    .map(mapDoc)

  const recentMapped = dedupeImages(
    recentRes.docs.filter((d) => Boolean(d.title && d.slug)).slice(0, 4).map(mapDoc),
  )

  const popularMapped = dedupeImages(
    (featuredMapped.length >= 4 ? featuredMapped : recentMapped).slice(0, 4),
  )

  const overlaySource =
    highlightCategoryId && highlightRes.docs.length > 0
      ? highlightRes.docs.filter((d) => Boolean(d.title && d.slug)).slice(0, 3).map(mapDoc)
      : featuredMapped.slice(4, 7).length === 3
        ? featuredMapped.slice(4, 7)
        : recentMapped.slice(0, 3)

  const overlayCards = dedupeImages(overlaySource, excludeHeroImage)

  const overlayHeading =
    highlightCategoryName ?? (locale === 'en' ? 'Featured guides' : locale === 'es' ? 'Guías destacadas' : 'Guias em foco')
  const overlayHref = highlightCategoryHref ?? `/${locale}/busca`

  const toTabItem = (item: (typeof recentMapped)[number]): TabPostItem => ({
    slug: item.slug,
    title: item.title,
    date: item.date,
    image: item.image,
    imageAlt: item.imageAlt,
    href: item.href,
  })

  return (
    <aside className="nxp-sidebar">
      {/* A3: Sidebar Top Rectangle (only renders when active) */}
      {sidebarAds['sidebar-top'] ? (
        <section className="nxp-sidebar-widget nxp-sidebar-ad-widget">
          <AdSlot ad={sidebarAds['sidebar-top']} locale={locale} variant="sidebar-rect" />
        </section>
      ) : null}

      {/* 1. Category 2x3 Photo Tiles + Series Chips */}
      <section className="nxp-sidebar-widget">
        <div className="nxp-widget-head">
          <h2>{copy.categories}</h2>
          <a href={`/${locale}/categorias`}>
            {locale === 'en' ? 'View all' : locale === 'es' ? 'Ver todas' : 'Ver todas'} ({categoriesRes.docs.filter((c) => Boolean(c.slug && c.name)).length})
          </a>
        </div>
        <div className="nxp-cat-tiles">
          {categoryTiles.map((tile) => (
            <a className="nxp-cat-tile" href={tile.href} key={`sb-cat-${tile.slug}`}>
              <img src={tile.image} alt={tile.name} width={240} height={160} />
              <span className="nxp-cat-pill">{tile.shortName}</span>
            </a>
          ))}
        </div>
        {seriesLinks.length > 0 ? (
          <div className="nxp-filter-chips" style={{ marginTop: 12 }}>
            {seriesLinks.map((series) => (
              <a className="nxp-filter-chip" href={series.href} key={`sb-series-${series.slug}`}>
                {series.shortName}
              </a>
            ))}
          </div>
        ) : null}
      </section>

      {/* 2. Compact Tools Promo Card */}
      {!compact && !hideToolsPromo ? (
        <section className="nxp-sidebar-widget">
          <a className="nxp-side-promo nxp-side-promo-flush" href={`/${locale}/ferramentas`}>
            <span className="nxp-tag tag-blue">{copy.tools}</span>
            <h3>
              {locale === 'en'
                ? 'Free interactive calculators & checklists'
                : locale === 'es'
                  ? 'Calculadoras y checklists gratuitos'
                  : 'Calculadoras e checklists gratuitos'}
            </h3>
            <p>
              {locale === 'en'
                ? 'NAS/RAID capacity, Zigbee matrix and security checklist with zero signup.'
                : locale === 'es'
                  ? 'Capacidad NAS/RAID, matriz Zigbee y checklist de seguridad sin registro.'
                  : 'Calcule NAS/RAID, compare sensores Zigbee e monte seu checklist de segurança.'}
            </p>
            <span className="nxp-side-promo-cta">{copy.tools} →</span>
          </a>
        </section>
      ) : null}

      {/* 3. 3 Stacked Mini Overlay Cards */}
      {!compact && overlayCards.length ? (
        <section className="nxp-sidebar-widget">
          <div className="nxp-widget-head">
            <h2>{overlayHeading}</h2>
            <a href={overlayHref}>{copy.allGuides}</a>
          </div>
          <div className="nxp-mini-overlay-stack">
            {overlayCards.map((post) => (
              <article className="nxp-overlay-card nxp-overlay-mini" key={`sb-ov-${post.slug}`}>
                <a className="nxp-overlay-link" href={post.href}>
                  <img src={post.image} alt={post.imageAlt} width={400} height={240} />
                  <div className="nxp-overlay-body">
                    <div className="nxp-meta nxp-meta-light">
                      <span>
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <polyline points="12 7 12 12 15.5 14" />
                        </svg>{' '}
                        {post.date}
                      </span>
                    </div>
                    <h3>{post.title}</h3>
                  </div>
                </a>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Interactive Tabbed Recent / Popular Widget */}
      {!compact && recentMapped.length ? (
        <section className="nxp-sidebar-widget">
          <PortalTabsWidget
            recentLabel={copy.recent}
            popularLabel={copy.popular}
            recentItems={recentMapped.map(toTabItem)}
            popularItems={popularMapped.map(toTabItem)}
          />
        </section>
      ) : null}

      {/* A4: Sidebar Bottom Skyscraper (only renders when active) */}
      {sidebarAds['sidebar-bottom'] ? (
        <section className="nxp-sidebar-widget nxp-sidebar-ad-widget">
          <AdSlot ad={sidebarAds['sidebar-bottom']} locale={locale} variant="sidebar-tall" />
        </section>
      ) : null}

      {/* 5. Signature Blue Newsletter Card (#097bed) */}
      {!hideNewsletter ? (
        <section className="nxp-sidebar-widget">
          <div className="nxp-newsletter-card">
            <h2>{copy.newsletter}</h2>
            <p>{copy.newsletterDesc}</p>
            <form action="/api/newsletter" method="post">
              <input name="locale" type="hidden" value={locale} />
              <input name="source" type="hidden" value={source} />
              <input name="company" type="text" className="sr-only" tabIndex={-1} autoComplete="off" />
              <label className="sr-only" htmlFor={`sb-nl-${source}`}>
                Email
              </label>
              <input
                id={`sb-nl-${source}`}
                name="email"
                type="email"
                placeholder={copy.newsletterInputPlaceholder}
                required
              />
              <button type="submit">{copy.newsletterSubmit}</button>
            </form>
          </div>
        </section>
      ) : null}
    </aside>
  )
}
