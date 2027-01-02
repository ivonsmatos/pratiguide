import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { AdSlot } from '@/components/AdSlot'
import { AffiliateRecommendations } from '@/components/AffiliateRecommendations'
import { ArticleContent } from '@/components/ArticleContent'
import { getActiveAdsForPositions } from '@/lib/ads'
import { loadAffiliateCatalog } from '@/lib/affiliateCatalog'
import { getAffiliateRuntimeConfig } from '@/lib/affiliateConfig'
import { CATEGORY_FALLBACK_SEARCHES, fallbackToAffiliateProduct } from '@/lib/affiliates'
import { getContentAlternates } from '@/lib/contentAlternates'
import { isArticleAvailable } from '@/lib/contentAvailability'
import { ContactForm } from '@/components/ContactForm'
import { PortalPagination } from '@/components/PortalPagination'
import { PortalSidebar } from '@/components/PortalSidebar'
import { GenericToolView } from '@/components/tools/GenericToolView'
import { NasRaidToolView } from '@/components/tools/NasRaidToolView'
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

type StructuredBlock = {
  blockType?: string
  items?: Array<Record<string, unknown>>
  title?: string | null
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function stripMarkdownToPlainText(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/\*\*([^*]+?)\*\*/g, '$1')
    .replace(/\*\*/g, '')
    .trim()
}

function renderCleanInlineText(value: string) {
  if (!value.includes('**') && !value.includes('[')) return value
  const parts: Array<string | { bold: string } | { label: string; href: string }> = []
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+?)\*\*/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(value)) !== null) {
    if (m.index > last) parts.push(value.slice(last, m.index).replace(/\*\*/g, ''))
    if (m[1] !== undefined && m[2] !== undefined) {
      const href = m[2]
      if (href.startsWith('/') || href.startsWith('https://') || href.startsWith('http://')) {
        parts.push({ label: m[1], href })
      } else {
        parts.push(m[1])
      }
    } else if (m[3] !== undefined) {
      parts.push({ bold: m[3] })
    }
    last = re.lastIndex
  }
  if (last < value.length) parts.push(value.slice(last).replace(/\*\*/g, ''))
  return parts.map((p, i) => {
    if (typeof p === 'string') return p
    if ('bold' in p) return <strong key={i}>{p.bold}</strong>
    const isExt = p.href.startsWith('http://') || p.href.startsWith('https://')
    return (
      <a
        key={i}
        href={p.href}
        {...(isExt ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {p.label}
      </a>
    )
  })
}

type Args = {
  params: Promise<{ locale: string; segments: string[] }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

const resolveRouteCached = cache(async (localeParam: string, segmentsKey: string, isDraft: boolean) => {
  if (!isLocale(localeParam)) return null
  const locale: Locale = localeParam

  const segments = segmentsKey ? segmentsKey.split('/') : []
  if (segments.length !== 1 && segments.length !== 2) return null

  const slug = segments.at(-1)
  if (!slug) return null

  const payload = await getPayload({ config: configPromise })

  // 1. Check Articles (published, or draft when Draft Mode is enabled)
  const articleResult = await payload.find({
    collection: 'articles',
    locale,
    draft: isDraft,
    overrideAccess: isDraft,
    where: isDraft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    depth: 1,
    limit: 1,
  })

  if (articleResult.docs[0]) {
    const article = articleResult.docs[0]
    if (!isDraft && !isArticleAvailable(article, locale)) return null
    const alternates = isDraft ? {} : await getContentAlternates(payload, 'articles', article.id)

    return {
      kind: 'article' as const,
      article,
      isDraftPreview: isDraft,
      alternates,
      locale,
      isLegacyUrl: segments.length === 2,
      slug,
    }
  }

  // 2. Check institutional Pages (single segment)
  if (segments.length === 1) {
    const pageResult = await payload.find({
      collection: 'pages',
      locale,
      where: {
        and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }],
      },
      depth: 0,
      limit: 1,
    })

    if (pageResult.docs[0]) {
      return {
        kind: 'page' as const,
        page: pageResult.docs[0],
        alternates: await getContentAlternates(payload, 'pages', pageResult.docs[0].id),
        locale,
        isLegacyUrl: false,
        slug,
      }
    }

    // 2b. Check Tools collection (short routes /pt/<slug>, /en/<slug>, /es/<slug>)
    const toolResult = await payload.find({
      collection: 'tools',
      locale,
      draft: isDraft,
      overrideAccess: isDraft,
      where: isDraft
        ? { slug: { equals: slug } }
        : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      depth: 1,
      limit: 1,
    })

    if (toolResult.docs[0]) {
      const tool = toolResult.docs[0]
      const alternates = isDraft ? {} : await getContentAlternates(payload, 'tools', tool.id)

      return {
        kind: 'tool' as const,
        tool,
        alternates,
        locale,
        isLegacyUrl: false,
        isDraftPreview: isDraft && tool._status !== 'published',
        slug: String(tool.slug),
      }
    }
  }

  // 3. Check Categories (single segment or legacy /categoria/<slug>)
  const isLegacyCategoryPrefix =
    segments.length === 2 && ['categoria', 'category', 'categorias'].includes(segments[0])

  if (segments.length === 1 || isLegacyCategoryPrefix) {
    const categoryResult = await payload.find({
      collection: 'categories',
      locale,
      where: { slug: { equals: slug } },
      depth: 0,
      limit: 1,
    })

    if (categoryResult.docs[0]) {
      const category = categoryResult.docs[0]
      const articlesInCategory = await payload.find({
        collection: 'articles',
        locale,
        where: {
          and: [
            { category: { equals: category.id } },
            { _status: { equals: 'published' } },
            {
              or: [
                { localOnly: { not_equals: true } },
                { originLocale: { equals: locale } },
              ],
            },
            ...(locale === 'pt' ? [] : [{ title: { exists: true } }, { slug: { exists: true } }]),
          ],
        },
        depth: 0,
        limit: 200,
        sort: '-publishedAt',
        select: {
          title: true,
          slug: true,
          excerpt: true,
          publishedAt: true,
          createdAt: true,
        },
      })

      return {
        kind: 'category' as const,
        category,
        alternates: await getContentAlternates(payload, 'categories', category.id),
        articles: articlesInCategory.docs,
        locale,
        isLegacyUrl: isLegacyCategoryPrefix,
        slug: String(category.slug),
      }
    }
  }

  // 4. Check Redirects collection and static slug aliases before returning 404
  const fullPath = `/${locale}/${segments.join('/')}`
  const STATIC_301_REDIRECTS: Record<string, string> = {
    '/en/basement-sump-pump-backup-power-and-flood-alarm-checklist-before-winter-storms':
      '/en/basement-sump-pump-backup-battery-sizing-before-snowmelt-season',
    '/pt/energia-solar-residencial-vale-a-pena-em-2026-custo-payback-e-como-dimensionar':
      '/pt/energia-solar-residencial-quantos-paineis-sua-conta-de-luz-realmente-pede',
    '/en/water-close-the-right-record-hydraulic-map-of-your-home-in-1-hour':
      '/en/water-close-the-right-record-by-building-the-hydraulic-map-of-the-house-in-1-hour',
    '/en/propolis-production-of-mandacaia-rational-collection-without-damaging-the':
      '/en/propolis-production-of-mandacaia-rational-collection-without-damaging-bee-colony',
    '/en/family-password-manager-start-without-locking-anyone':
      '/en/password-manager-for-family-start-without-locking-anyone',
    '/en/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet':
      '/en/cloudless-automation-why-your-home-does-not-need-to-depend-on-the-internet',
  }
  if (STATIC_301_REDIRECTS[fullPath]) {
    return {
      kind: 'redirect' as const,
      to: STATIC_301_REDIRECTS[fullPath],
      type: '301',
      locale,
      isLegacyUrl: false,
      slug,
    }
  }
  const redirectResult = await payload.find({
    collection: 'redirects',
    where: {
      and: [{ from: { equals: fullPath } }, { locale: { equals: locale } }],
    },
    limit: 1,
    depth: 0,
  })
  if (redirectResult.docs[0]) {
    return {
      kind: 'redirect' as const,
      to: String(redirectResult.docs[0].to),
      type: String(redirectResult.docs[0].type),
      locale,
      isLegacyUrl: false,
      slug,
    }
  }

  return null
})

async function resolveRoute(params: Awaited<Args['params']>) {
  const { isEnabled } = await draftMode()
  return resolveRouteCached(params.locale, params.segments.join('/'), isEnabled)
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const route = await resolveRoute(await params)
  if (!route || route.isLegacyUrl || route.kind === 'redirect') return {}
  const base = getSiteUrl()

  if (route.kind === 'category') {
    const description =
      route.category.description ??
      (route.locale === 'en'
        ? `Practical guides to ${String(route.category.name)} on PratiGuide.`
        : route.locale === 'es'
          ? `Guías prácticas de ${String(route.category.name)} en PratiGuide.`
          : `Guias práticos de ${String(route.category.name)} no PratiGuide.`)
    const canonical = `${base}/${route.locale}/${route.slug}`
    return {
      title: formatSeoTitle(String(route.category.name)),
      description,
      alternates: { canonical, languages: Object.fromEntries(Object.entries(route.alternates).map(([key, path]) => [key, `${base}${path}`])) },
      openGraph: { title: String(route.category.name), description, url: canonical, type: 'website' },
      robots: route.articles.length === 0 ? { index: false, follow: true } : undefined,
    }
  }

  if (route.kind === 'tool') {
    const metaTitle = route.tool.seo?.metaTitle ?? route.tool.name
    const metaDesc = route.tool.seo?.metaDescription ?? route.tool.answer?.directAnswer ?? ''
    const canonical = `${base}/${route.locale}/${route.slug}`
    const languages: Record<string, string> = {}
    for (const [langKey, relPath] of Object.entries(route.alternates)) {
      languages[langKey] = `${base}${relPath}`
    }
    return {
      title: formatSeoTitle(String(metaTitle)),
      description: String(metaDesc),
      alternates: {
        canonical,
        languages,
      },
      openGraph: {
        title: String(metaTitle),
        description: String(metaDesc),
        url: canonical,
        type: 'website',
      },
      robots:
        route.isDraftPreview || route.tool.seo?.noIndex
          ? { index: false, follow: false }
          : undefined,
    }
  }

  if (route.kind === 'page') {
    const metaTitle = route.page.seo?.metaTitle ?? route.page.title
    const metaDesc = route.page.seo?.metaDescription ?? route.page.answer?.directAnswer ?? ''
    const canonical = `${base}/${route.locale}/${route.slug}`
    return {
      title: formatSeoTitle(String(metaTitle)),
      description: String(metaDesc),
      alternates: { canonical, languages: Object.fromEntries(Object.entries(route.alternates).map(([key, path]) => [key, `${base}${path}`])) },
      openGraph: { title: String(metaTitle), description: String(metaDesc), url: canonical, type: 'website' },
      robots: route.page.seo?.noIndex ? { index: false, follow: true } : undefined,
    }
  }

  const metaTitle = route.article.seo?.metaTitle ?? route.article.title
  const metaDesc = route.article.seo?.metaDescription ?? route.article.excerpt ?? ''
  const canonical = `${base}/${route.locale}/${route.slug}`
  const catObj =
    typeof route.article.category === 'object' && route.article.category ? route.article.category : null
  const cover = getCoverForArticle({
    title: route.article.title,
    slug: route.article.slug,
    categorySlug: catObj?.slug ? String(catObj.slug) : undefined,
    categoryName: catObj?.name ? String(catObj.name) : undefined,
    locale: route.locale,
  })
  const ogImageUrl =
    typeof route.article.seo?.ogImage === 'object' && route.article.seo.ogImage?.url
      ? String(route.article.seo.ogImage.url)
      : typeof route.article.heroImage === 'object' && route.article.heroImage?.url
        ? String(route.article.heroImage.url)
        : cover.src
  const absoluteOgImage = ogImageUrl.startsWith('http') ? ogImageUrl : `${base}${ogImageUrl}`

  const languages: Record<string, string> = {}
  for (const [langKey, relPath] of Object.entries(route.alternates)) {
    languages[langKey] = `${base}${relPath}`
  }

  return {
    title: formatSeoTitle(String(metaTitle)),
    description: String(metaDesc),
    alternates: {
      canonical,
      languages,
    },
    robots: route.isDraftPreview || route.article.seo?.noIndex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'article',
      title: String(metaTitle),
      description: String(metaDesc),
      url: canonical,
      publishedTime: route.article.publishedAt ?? route.article.createdAt,
      modifiedTime: route.article.updatedAt,
      images: [{ url: absoluteOgImage, width: 1600, height: 900, alt: cover.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: String(metaTitle),
      description: String(metaDesc),
      images: [absoluteOgImage],
    },
  }
}

export default async function DynamicSegmentPage({ params, searchParams }: Args) {
  const route = await resolveRoute(await params)
  if (!route) notFound()
  if (route.kind === 'redirect') {
    if (route.type === '301') permanentRedirect(route.to)
    redirect(route.to)
  }
  if (route.isLegacyUrl) {
    permanentRedirect(`/${route.locale}/${route.slug}`)
  }

  const base = getSiteUrl()
  const copy = uiCopy[route.locale]

  if (route.kind === 'tool') {
    const query = searchParams ? await searchParams : {}
    if (route.tool.component === 'nas-raid') {
      const payload = await getPayload({ config: configPromise })
      const affiliateProducts = await loadAffiliateCatalog(payload)
      const affiliateConfig = getAffiliateRuntimeConfig()
      return (
        <NasRaidToolView
          tool={route.tool}
          locale={route.locale}
          isDraftPreview={route.isDraftPreview}
          searchParams={query}
          affiliateProducts={affiliateProducts}
          affiliateConfig={affiliateConfig}
        />
      )
    }
    if (
      route.tool.component === 'paint' ||
      route.tool.component === 'bee-hive' ||
      route.tool.component === 'genealogy' ||
      route.tool.component === 'homelab-power' ||
      route.tool.component === 'breach-24h' ||
      route.tool.component === 'flooring' ||
      route.tool.component === 'backup-321' ||
      route.tool.component === 'zigbee-mesh' ||
      route.tool.component === 'home-maintenance' ||
      route.tool.component === 'scam-simulator' ||
      route.tool.component === 'surname-variants' ||
      route.tool.component === 'bee-calendar' ||
      route.tool.component === 'ac-btu' ||
      route.tool.component === 'passphrase' ||
      route.tool.component === 'ups-sizing' ||
      route.tool.component === 'hourly-rate' ||
      route.tool.component === 'compound-interest' ||
      route.tool.component === 'fuel-trip' ||
      route.tool.component === 'loan-sac-price' ||
      route.tool.component === 'percentage-rule3' ||
      route.tool.component === 'bbq-party'
    ) {
      return (
        <GenericToolView
          tool={route.tool}
          locale={route.locale}
          isDraftPreview={route.isDraftPreview}
        />
      )
    }
    notFound()
  }

  if (route.kind === 'page') {
    const canonicalUrl = `${base}/${route.locale}/${route.slug}`
    const isAbout = ['sobre', 'about', 'sobre-nosotros'].includes(route.slug)
    const isContact = ['contato', 'contact', 'contacto'].includes(route.slug)
    const query = isContact && searchParams ? await searchParams : {}
    const schemaType = isAbout ? 'AboutPage' : isContact ? 'ContactPage' : 'WebPage'
    const jsonLd: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': schemaType,
        name: route.page.title,
        description: route.page.seo?.metaDescription ?? route.page.answer?.directAnswer ?? '',
        url: canonicalUrl,
        inLanguage: route.locale,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'PratiGuide',
        url: base,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${route.locale}` },
          { '@type': 'ListItem', position: 2, name: route.page.title, item: canonicalUrl },
        ],
      },
    ]

    return (
      <main className="nxp-inner-page">
        <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

        <div className="nxp-page-title">
          <div className="site-container">
            <h1 className="nxp-page-title-heading">{route.page.title}</h1>
            <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
              <a href={`/${route.locale}`}>{copy.home}</a>
              <span>/</span>
              <span className="current">{route.page.title}</span>
            </nav>
          </div>
        </div>

        <div className="site-container nxp-article-split">
          <article className="nxp-article-main">
            {isAbout ? (
              <section className="nxp-author-profile">
                <div className="nxp-author-profile-badge" aria-hidden="true">
                  PG
                </div>
                <div className="nxp-author-profile-copy">
                  <h2>PratiGuide Editorial</h2>
                  <p className="nxp-author-profile-url">pratiguide.com</p>
                  <p>{copy.footerTagline}</p>
                  <div className="nxp-author-profile-links">
                    <a href={`/${route.locale}/${copy.pages.howWeWork}`}>{copy.howWeWork}</a>
                    <a href={`/${route.locale}/${copy.pages.editorialPolicy}`}>{copy.editorialPolicy}</a>
                    <a href={`/${route.locale}/${copy.pages.contact}`}>{copy.contact}</a>
                  </div>
                </div>
              </section>
            ) : null}

            {route.page.answer?.directAnswer ? (
              <section className="direct-answer" aria-label={copy.directAnswer}>
                <span className="section-kicker">{copy.directAnswer}</span>
                <p>{route.page.answer.directAnswer}</p>
              </section>
            ) : null}

            {route.page.body && typeof route.page.body === 'object' ? (
              <div className="article-content">
                <div className="prose">
                  <RichText
                    data={route.page.body as Parameters<typeof RichText>[0]['data']}
                    disableContainer
                  />
                </div>
              </div>
            ) : null}

            {isContact ? (
              <ContactForm
                locale={route.locale}
                sent={query.sent === '1'}
                hasError={query.error === '1'}
                deliveryError={query.error === 'delivery'}
              />
            ) : null}
          </article>

          <PortalSidebar locale={route.locale} source={`page:${route.slug}`} />
        </div>
      </main>
    )
  }

  if (route.kind === 'category') {
    const query = searchParams ? await searchParams : {}
    const canonicalUrl = `${base}/${route.locale}/${route.slug}`
    const categoryName = String(route.category.name)
    const shortCategory = getShortCategoryLabel(route.slug, categoryName, route.locale)
    const categoryDescription =
      route.category.description ??
      `Guias práticos de ${categoryName.toLowerCase()} com passo a passo, critérios claros e fontes oficiais.`
    const jsonLd: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: categoryName,
        description: categoryDescription,
        url: canonicalUrl,
        inLanguage: route.locale,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${route.locale}` },
          { '@type': 'ListItem', position: 2, name: categoryName, item: canonicalUrl },
        ],
      },
    ]

    if (route.articles.length) {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: categoryName,
        itemListElement: route.articles.map((article, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: String(article.title),
          url: `${base}/${route.locale}/${String(article.slug)}`,
        })),
      })
    }

    const pageSize = 12
    const totalDocs = route.articles.length
    const totalPages = Math.max(1, Math.ceil(totalDocs / pageSize))
    const rawPage = Array.isArray(query.page) ? query.page[0] : query.page
    const currentPage = Math.min(
      Math.max(1, Number.parseInt(rawPage ?? '1', 10) || 1),
      totalPages,
    )
    const startIdx = (currentPage - 1) * pageSize
    const pageSlice = route.articles.slice(startIdx, startIdx + pageSize)

    const nichePool = getNicheCoverPool(route.slug)

    // Keep covers strictly on-topic within this category's own pool and guarantee
    // zero repeated covers within any 3-card horizontal row.
    const rowUsed = new Set<string>()
    const cards = pageSlice.map((article, idx) => {
      if (idx % 3 === 0) rowUsed.clear()
      const cover = getCoverForArticle({
        title: article.title,
        slug: article.slug,
        categorySlug: route.slug,
        categoryName,
        locale: route.locale,
      })
      let img = cover.src
      let alt = cover.alt

      if (rowUsed.has(img)) {
        const startOffset = (startIdx + idx) % nichePool.length
        const rotated = [...nichePool.slice(startOffset), ...nichePool.slice(0, startOffset)]
        const pick = rotated.find((c) => !rowUsed.has(c.src))
        if (pick) {
          img = pick.src
          alt = `${pick.alt} no guia ${String(article.title ?? '')}`
        }
      }
      rowUsed.add(img)

      return {
        id: article.id,
        slug: String(article.slug),
        title: String(article.title ?? ''),
        excerpt: String(article.excerpt ?? ''),
        author: copy.authorTeam,
        date: formatDateByLocale(article.publishedAt ?? article.createdAt, route.locale, true),
        image: img,
        imageAlt: alt,
      }
    })

    const topRowCards = cards.slice(0, 6)
    const bottomRowCards = cards.slice(6)
    const readMoreLabel =
      route.locale === 'en' ? 'Read more' : route.locale === 'es' ? 'Leer guía' : 'Ler guia'
    const promoKicker =
      route.locale === 'en'
        ? 'FREE PRACTICAL TOOLS'
        : route.locale === 'es'
          ? 'HERRAMIENTAS GRATUITAS'
          : 'FERRAMENTAS GRATUITAS DO PORTAL'
    const promoTitle =
      route.locale === 'en'
        ? 'Calculate NAS/RAID capacity, compare Zigbee devices and generate your security checklist'
        : route.locale === 'es'
          ? 'Calcula capacidad NAS/RAID, compara dispositivos Zigbee y genera tu checklist de seguridad'
          : 'Calcule NAS/RAID, compare sensores Zigbee e gere seu checklist de segurança sem cadastro'
    const promoCta =
      route.locale === 'en'
        ? 'Open tools'
        : route.locale === 'es'
          ? 'Abrir herramientas'
          : 'Abrir ferramentas'

    const renderBoxCard = (card: (typeof cards)[number]) => (
      <article className="nxp-box-card" key={card.id}>
        <a className="nxp-box-thumb" href={`/${route.locale}/${card.slug}`}>
          <img src={card.image} alt={card.imageAlt} width={520} height={325} />
        </a>
        <div className="nxp-box-details">
          <div className="nxp-box-meta">
            <span className="nxp-tag-soft">{shortCategory}</span>
            <span className="nxp-box-author">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              {card.author}
            </span>
          </div>
          <h2>
            <a href={`/${route.locale}/${card.slug}`}>{card.title}</a>
          </h2>
          {card.excerpt ? <p>{card.excerpt}</p> : null}
          <a className="nxp-btn-primary nxp-box-cta" href={`/${route.locale}/${card.slug}`}>
            {readMoreLabel}
          </a>
        </div>
      </article>
    )

    return (
      <main className="nxp-inner-page">
        <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

        {/* NextPage #/cat-page Breadcrumb Bar (#e6f2fd) */}
        <div className="nxp-page-title">
          <div className="site-container">
            <h1 className="nxp-page-title-heading">{categoryName}</h1>
            <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
              <a href={`/${route.locale}`}>{copy.home}</a>
              <span>/</span>
              <span className="current">{shortCategory}</span>
            </nav>
          </div>
        </div>

        <div className="site-container nxp-article-split">
          <div className="nxp-article-main">
            <div className="nxp-cat-intro">
              <p>{categoryDescription}</p>
              <div className="nxp-cat-intro-meta">
                <span>{copy.articleCount(totalDocs)}</span>
                <a href={`/${route.locale}/glossario`}>{copy.glossary} →</a>
                <a href={`/${route.locale}/ferramentas`}>{copy.tools} →</a>
              </div>
            </div>

            {cards.length ? (
              <>
                <div className="nxp-box-grid">{topRowCards.map(renderBoxCard)}</div>

                {bottomRowCards.length ? (
                  <>
                    <a className="nxp-inline-banner" href={`/${route.locale}/ferramentas`}>
                      <div>
                        <span className="nxp-banner-kicker">{promoKicker}</span>
                        <strong>{promoTitle}</strong>
                      </div>
                      <span className="nxp-banner-cta">{promoCta} →</span>
                    </a>
                    <div className="nxp-box-grid">{bottomRowCards.map(renderBoxCard)}</div>
                  </>
                ) : null}

                <PortalPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  buildHref={(p) => `/${route.locale}/${route.slug}?page=${p}`}
                  ariaLabel={`Paginação de ${categoryName}`}
                />
              </>
            ) : (
              <div className="empty-results">
                <h2>{copy.emptyCategory}</h2>
                <p>
                  <a href={`/${route.locale}/busca`}>{copy.allGuides}</a>
                </p>
              </div>
            )}
          </div>

          <PortalSidebar
            locale={route.locale}
            source={`category:${route.slug}`}
            highlightCategoryId={route.category.id}
            highlightCategoryName={shortCategory}
            highlightCategoryHref={`/${route.locale}/${route.slug}`}
          />
        </div>
      </main>
    )
  }

  // Article View: NextPage #/blog-details layout with Related Posts & rich sidebar
  const payload = await getPayload({ config: configPromise })
  const categoryObj =
    typeof route.article.category === 'object' && route.article.category ? route.article.category : null
  const category = categoryObj ? String(categoryObj.name ?? 'PratiGuide') : 'PratiGuide'
  const categorySlug = categoryObj?.slug ? String(categoryObj.slug) : undefined
  const categoryId = categoryObj?.id ?? (typeof route.article.category === 'number' || typeof route.article.category === 'string' ? route.article.category : undefined)
  const shortCategory = getShortCategoryLabel(categorySlug, category, route.locale)
  const categoryTagClass = getCategoryTagClass(categorySlug)
  const categoryPath = categorySlug
    ? `/${route.locale}/${categorySlug}`
    : `/${route.locale}/busca?category=${encodeURIComponent(category)}`
  const cover = getCoverForArticle({
    title: route.article.title,
    slug: route.article.slug,
    categorySlug,
    categoryName: category,
    locale: route.locale,
  })
  const heroImage =
    typeof route.article.heroImage === 'object' && route.article.heroImage?.url
      ? String(route.article.heroImage.url)
      : cover.src
  const heroAlt =
    typeof route.article.heroImage === 'object' && route.article.heroImage?.alt
      ? String(route.article.heroImage.alt)
      : cover.alt
  const publishedIso = route.article.publishedAt ?? route.article.createdAt
  const publishedDisplay = formatDateByLocale(publishedIso, route.locale, false)
  const publishedShort = formatDateByLocale(publishedIso, route.locale, true)
  const factCheckedDisplay = route.article.lastFactCheckedAt
    ? formatDateByLocale(route.article.lastFactCheckedAt, route.locale, false)
    : null
  const canonicalUrl = `${base}/${route.locale}/${route.slug}`
  const categoryUrl = `${base}${categoryPath}`
  const absoluteHero = heroImage.startsWith('http') ? heroImage : `${base}${heroImage}`

  const sameCategoryRes = categoryId
    ? await payload.find({
        collection: 'articles',
        locale: route.locale,
        where: {
          and: [
            { category: { equals: categoryId } },
            { _status: { equals: 'published' } },
            { id: { not_equals: route.article.id } },
            {
              or: [
                { localOnly: { not_equals: true } },
                { originLocale: { equals: route.locale } },
              ],
            },
            ...(route.locale === 'pt' ? [] : [{ title: { exists: true } }, { slug: { exists: true } }]),
          ],
        },
        depth: 0,
        limit: 12,
        sort: '-publishedAt',
        select: {
          title: true,
          slug: true,
          publishedAt: true,
          createdAt: true,
        },
      })
    : { docs: [] }

  const featuredSet = new Set(EDITORIAL_FEATURED_SLUGS)
  const mapCard = (doc: (typeof sameCategoryRes.docs)[number]) => {
    const cSlug = categorySlug
    const cName = category
    const cCover = getCoverForArticle({
      title: doc.title,
      slug: doc.slug,
      categorySlug: cSlug,
      categoryName: cName,
      locale: route.locale,
    })
    return {
      id: doc.id,
      slug: String(doc.slug ?? doc.id),
      title: String(doc.title ?? ''),
      categorySlug: cSlug,
      shortCategory: getShortCategoryLabel(cSlug, cName, route.locale),
      date: formatDateByLocale(doc.publishedAt ?? doc.createdAt, route.locale, true),
      author: copy.authorTeam,
      image: cCover.src,
      imageAlt: cCover.alt,
      isFeatured: featuredSet.has(String(doc.slug ?? '')),
    }
  }

  const dedupeCards = <T extends { image: string; imageAlt: string; categorySlug?: string; title: string }>(
    list: T[],
    excludeImage?: string,
  ): T[] => {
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

  const sameCatMapped = sameCategoryRes.docs
    .filter((d) => Boolean(d.title && d.slug))
    .map(mapCard)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))

  const relatedPosts = dedupeCards(sameCatMapped.slice(0, 3), heroImage)
  const prevPost = sameCatMapped[0] ?? null
  const nextPost = sameCatMapped[1] ?? null

  const relatedPills = ['tag-red', 'tag-blue', 'tag-green']
  const relatedHeading =
    route.locale === 'en' ? 'Related Posts' : route.locale === 'es' ? 'Artículos relacionados' : 'Posts relacionados'
  const prevLabel =
    route.locale === 'en' ? 'Previous guide' : route.locale === 'es' ? 'Guía anterior' : 'Guia anterior'
  const nextLabel =
    route.locale === 'en' ? 'Next guide' : route.locale === 'es' ? 'Siguiente guía' : 'Próximo guia'
  const authorBioText =
    route.locale === 'en'
      ? 'Independent editorial desk focused on practical, verifiable guides tested on real home setups, always citing official documentation and explicit safety limits.'
      : route.locale === 'es'
        ? 'Redacción independiente dedicada a guías prácticas verificables con fuentes oficiales, pasos claros y límites de seguridad declarados.'
        : 'Redação independente dedicada a guias práticos verificáveis, escritos com fontes oficiais, passos testados e limites claros de segurança.'

  const slugifyTag = (val: string) =>
    val
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

  const ClockSvg = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  )
  const UserSvg = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )

  const blocks = Array.isArray(route.article.content)
    ? (route.article.content as StructuredBlock[])
    : []
  const faqItems = blocks.find((block) => block.blockType === 'faq')?.items ?? []
  const stepsBlock = blocks.find((block) => block.blockType === 'steps')
  const stepItems = stepsBlock?.items ?? []
  const takeaways = Array.isArray(route.article.answer?.keyTakeaways)
    ? route.article.answer.keyTakeaways
    : []
  const entities = Array.isArray(route.article.entities)
    ? route.article.entities
        .map((entity) => (typeof entity === 'object' && entity && 'term' in entity ? String(entity.term) : null))
        .filter((term): term is string => Boolean(term))
    : []
  const authorName =
    typeof route.article.author === 'object' && route.article.author?.name
      ? String(route.article.author.name)
      : copy.authorTeam

  const articleLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: route.article.title,
    description: route.article.seo?.metaDescription ?? route.article.excerpt,
    mainEntityOfPage: canonicalUrl,
    image: absoluteHero,
    inLanguage: route.locale,
    datePublished: publishedIso,
    dateModified: route.article.updatedAt,
    author: {
      '@type': 'Person',
      name: authorName,
      url: `${base}/${route.locale}/${copy.pages.about}`,
    },
    publisher: { '@type': 'Organization', name: 'PratiGuide', url: base },
  }
  if (route.article.answer?.speakableSummary) {
    articleLd.speakable = {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.direct-answer p'],
    }
  }
  if (entities.length) {
    articleLd.about = entities.map((term) => ({ '@type': 'Thing', name: term }))
  }

  const jsonLd: Record<string, unknown>[] = [
    articleLd,
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${route.locale}` },
        { '@type': 'ListItem', position: 2, name: category, item: categoryUrl },
        { '@type': 'ListItem', position: 3, name: route.article.title, item: canonicalUrl },
      ],
    },
  ]

  if (faqItems.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: String(item.question ?? ''),
        acceptedAnswer: { '@type': 'Answer', text: stripMarkdownToPlainText(String(item.answer ?? '')) },
      })),
    })
  }
  if (stepItems.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: stepsBlock?.title ?? route.article.title,
      step: stepItems.map((item, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: String(item.title ?? ''),
        text: String(item.description ?? ''),
      })),
    })
  }
  if (takeaways.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${copy.keyTakeaways}: ${String(route.article.title)}`,
      itemListElement: takeaways.map((takeaway, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: String(takeaway?.text ?? ''),
      })),
    })
  }

  const articleAds = await getActiveAdsForPositions(route.locale, [
    'article-in-content',
    'article-end',
  ])

  return (
    <main className="nxp-article-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      {/* NextPage Light-Blue Breadcrumb Bar (#e6f2fd) */}
      <div className="nxp-page-title">
        <div className="site-container">
          <p className="nxp-page-title-heading">{category}</p>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${route.locale}`}>{copy.home}</a>
            <span>/</span>
            <a href={categoryPath}>{shortCategory}</a>
            <span>/</span>
            <span className="current">{route.article.title}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        {/* Left Main Article Column (75% / col-lg-9) */}
        <article className="nxp-article-main">
          {/* NextPage Overlay Hero Card inside Main Column */}
          <header className="nxp-overlay-card nxp-article-hero">
            <img alt={heroAlt} src={heroImage} width={1600} height={900} />
            <div className="nxp-overlay-body">
              <div className="nxp-meta nxp-meta-light nxp-hero-meta-row">
                <a className={`nxp-tag nxp-tag-inline ${categoryTagClass}`} href={categoryPath}>
                  {shortCategory}
                </a>
                <span>
                  <ClockSvg /> {publishedShort}
                </span>
                <a href={`/${route.locale}/${copy.pages.about}`}>
                  <UserSvg /> {authorName}
                </a>
                {factCheckedDisplay ? (
                  <span>
                    {copy.verifiedOn}: {factCheckedDisplay}
                  </span>
                ) : null}
              </div>
              <h1>{route.article.title}</h1>
            </div>
          </header>

          {route.article.hasAffiliateLinks ? (
            <aside className="callout callout-info" style={{ marginBottom: 24 }}>
              {copy.affiliateDisclosure}
            </aside>
          ) : null}

          {route.article.answer?.directAnswer ? (
            <section className="direct-answer" aria-label={copy.directAnswer}>
              <span className="section-kicker">{copy.directAnswer}</span>
              <p>{renderCleanInlineText(route.article.answer.directAnswer)}</p>
            </section>
          ) : null}

          {takeaways.length ? (
            <section className="key-takeaways" aria-labelledby="takeaways-title">
              <h2 id="takeaways-title">{copy.keyTakeaways}</h2>
              <ul>
                {takeaways.map((takeaway, index) => (
                  <li key={takeaway?.id ?? index}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p>{takeaway?.text ? renderCleanInlineText(takeaway.text) : null}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <ArticleContent
            content={route.article.content}
            inArticleAd={
              articleAds['article-in-content'] ? (
                <AdSlot
                  ad={articleAds['article-in-content']}
                  locale={route.locale}
                  variant="in-article"
                />
              ) : null
            }
          />

          {await (async () => {
            const affiliateConfig = getAffiliateRuntimeConfig()
            const catalog = await loadAffiliateCatalog(payload)
            // Respect persisted article decisions and prioritize explicitly approved offers.
            const relations = await payload.find({
              collection: 'content-affiliate-relations' as never,
              where: {
                contentType: { equals: 'article' },
                contentId: { equals: String(route.article.id) },
              },
              limit: 100,
              depth: 0,
            }).catch(() => null)
            const byProduct = new Map<string, { status: string; relevanceScore: number }>()
            for (const raw of relations?.docs ?? []) {
              const rel = raw as unknown as { productInternalId: string; status: string; relevanceScore: number }
              byProduct.set(rel.productInternalId, rel)
            }
            const affiliateProducts = catalog.flatMap((product) => {
              const relation = byProduct.get(product.id)
              if (!relation) return [product]
              // Respect an explicit admin disable for ANY provider (Amazon, AliExpress, Mercado Livre).
              if (relation.status === 'disabled') return []
              // Mercado Livre additionally stays hidden while pending review (not yet approved).
              if (product.provider === 'mercadolivre' && relation.status === 'pending_review') return []
              if (relation.status !== 'manual_approved' && relation.status !== 'auto_published') return [product]
              // Only an explicitly reviewed association overrides editorial ranking.
              return [{
                ...product,
                relevanceScore: relation.relevanceScore,
                relatedArticleSlugs: relation.status === 'manual_approved' || product.provider === 'mercadolivre'
                  ? [...new Set([...(product.relatedArticleSlugs ?? []), route.slug])]
                  : product.relatedArticleSlugs,
              }]
            })
            // Guarantee visible coverage: if the catalog has no product for this
            // category, append the category's contextual search fallback so every
            // article (incl. informational) still shows one compliant recommendation.
            const hasCatalogMatch = affiliateProducts.some(
              (p) =>
                p.active &&
                p.availabilityConfirmed &&
                p.validationStatus === 'validated' &&
                ((categorySlug && p.relatedCategories?.includes(categorySlug)) ||
                  p.relatedArticleSlugs?.includes(route.slug)),
            )
            // Never let the category fallback reintroduce an offer the admin disabled for
            // this article (respects the persisted decision even for the synthetic fallback).
            const fallbackDisabled =
              categorySlug && byProduct.get(`fallback-${categorySlug}`)?.status === 'disabled'
            const productsWithFallback =
              !hasCatalogMatch && !fallbackDisabled && categorySlug && CATEGORY_FALLBACK_SEARCHES[categorySlug]
                ? [...affiliateProducts, fallbackToAffiliateProduct(CATEGORY_FALLBACK_SEARCHES[categorySlug])]
                : affiliateProducts
            return (
              <AffiliateRecommendations
                locale={route.locale}
                products={productsWithFallback}
                tags={affiliateConfig.tags}
                enabledGlobalMarkets={affiliateConfig.enabledGlobalMarkets}
                mode="article"
                placement="article_contextual"
                articleSlug={route.slug}
                categorySlug={categorySlug}
                maxItems={3}
              />
            )
          })()}

          {await (async () => {
            const rawLinks = Array.isArray(route.article.editorialLinks)
              ? (route.article.editorialLinks as Array<{
                  kind?: string
                  title?: string
                  slug?: string
                  anchor?: string
                }>)
              : []
            if (rawLinks.length === 0) return null
            const resolved: Array<{ href: string; label: string }> = []
            for (const link of rawLinks) {
              const targetSlug = typeof link?.slug === 'string' ? link.slug.replace(/^\/(pt|en|es)\//, '').trim() : ''
              if (!targetSlug || targetSlug === route.slug) continue
              if (link.kind === 'category') {
                const catCheck = await payload.find({
                  collection: 'categories',
                  locale: route.locale,
                  where: { slug: { equals: targetSlug } },
                  limit: 1,
                  depth: 0,
                  select: { slug: true },
                })
                if (catCheck.docs[0]?.slug) {
                  resolved.push({
                    href: `/${route.locale}/${catCheck.docs[0].slug}`,
                    label: link.anchor || link.title || targetSlug,
                  })
                }
              } else if (link.kind === 'tool') {
                const toolCheck = await payload.find({
                  collection: 'tools',
                  locale: route.locale,
                  where: {
                    and: [{ slug: { equals: targetSlug } }, { _status: { equals: 'published' } }],
                  },
                  limit: 1,
                  depth: 0,
                  select: { slug: true },
                })
                if (toolCheck.docs[0]?.slug) {
                  resolved.push({
                    href: `/${route.locale}/${toolCheck.docs[0].slug}`,
                    label: link.anchor || link.title || targetSlug,
                  })
                }
              } else {
                const artCheck = await payload.find({
                  collection: 'articles',
                  locale: route.locale,
                  where: {
                    and: [
                      { slug: { equals: targetSlug } },
                      { _status: { equals: 'published' } },
                      {
                        or: [
                          { localOnly: { not_equals: true } },
                          { originLocale: { equals: route.locale } },
                        ],
                      },
                    ],
                  },
                  limit: 1,
                  depth: 0,
                  select: { slug: true, title: true },
                })
                if (artCheck.docs[0]?.slug) {
                  resolved.push({
                    href: `/${route.locale}/${artCheck.docs[0].slug}`,
                    label: link.anchor || String(artCheck.docs[0].title ?? link.title ?? targetSlug),
                  })
                }
              }
            }
            if (resolved.length === 0) return null
            return (
              <section className="callout callout-info" style={{ marginTop: 24, marginBottom: 24 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>
                  {route.locale === 'en'
                    ? 'Continue reading'
                    : route.locale === 'es'
                      ? 'Seguir leyendo'
                      : 'Continue lendo no PratiGuide'}
                </strong>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {resolved.map((item) => (
                    <li key={item.href}>
                      <a href={item.href}>{item.label}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })()}

          {/* Tags + Category Meta Row matching NextPage .meta */}
          <div className="nxp-post-meta-bar">
            <div className="nxp-post-tags">
              <strong>Tags:</strong>
              {entities.length ? (
                entities.slice(0, 6).map((term) => (
                  <a href={`/${route.locale}/glossario#${slugifyTag(term)}`} key={term}>
                    {term}
                  </a>
                ))
              ) : (
                <a href={categoryPath}>{shortCategory}</a>
              )}
            </div>
            <div className="nxp-post-published">
              <span>
                {copy.publishedOn} {publishedDisplay}
              </span>
            </div>
          </div>

          {/* Author Bio Box matching NextPage .author-area (#f2f8fe) */}
          <section className="nxp-author-box" aria-label={authorName}>
            <div className="nxp-author-avatar" aria-hidden="true">
              PG
            </div>
            <div className="nxp-author-body">
              <h2>{authorName}</h2>
              <p>{authorBioText}</p>
              <a href={`/${route.locale}/${copy.pages.howWeWork}`}>{copy.howWeWork} →</a>
            </div>
          </section>

          {/* Previous / Next Post Navigation */}
          {prevPost || nextPost ? (
            <nav className="nxp-post-nav" aria-label="Navegação entre guias">
              {prevPost ? (
                <a className="nxp-post-nav-card" href={`/${route.locale}/${prevPost.slug}`}>
                  <span>← {prevLabel}</span>
                  <strong>{prevPost.title}</strong>
                </a>
              ) : (
                <div />
              )}
              {nextPost ? (
                <a className="nxp-post-nav-card next" href={`/${route.locale}/${nextPost.slug}`}>
                  <span>{nextLabel} →</span>
                  <strong>{nextPost.title}</strong>
                </a>
              ) : (
                <div />
              )}
            </nav>
          ) : null}

          {/* A8: Article End Banner (invisible when empty) */}
          {articleAds['article-end'] ? (
            <div className="nxp-article-end-ad-wrap">
              <AdSlot ad={articleAds['article-end']} locale={route.locale} variant="leaderboard" />
            </div>
          ) : null}

          {/* RELATED POSTS: Exact NextPage 3-column grid with red/blue/green pills! */}
          {relatedPosts.length ? (
            <section className="nxp-related-posts" aria-labelledby="related-posts-heading">
              <h2 id="related-posts-heading">{relatedHeading}</h2>
              <div className="nxp-related-grid">
                {relatedPosts.map((post, idx) => (
                  <article className="nxp-post-card" key={`rel-${post.slug}`}>
                    <a className="nxp-post-card-thumb" href={`/${route.locale}/${post.slug}`}>
                      <img src={post.image} alt={post.imageAlt} width={520} height={330} />
                      <span className={`nxp-tag ${relatedPills[idx % relatedPills.length]}`}>
                        {post.shortCategory}
                      </span>
                    </a>
                    <div className="nxp-meta">
                      <span>
                        <ClockSvg /> {post.date}
                      </span>
                      <span>
                        <UserSvg /> {post.author}
                      </span>
                    </div>
                    <h3>
                      <a href={`/${route.locale}/${post.slug}`}>{post.title}</a>
                    </h3>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </article>

        {/* Right Sidebar (25% / col-lg-3) shared across all inner pages */}
        <PortalSidebar
          locale={route.locale}
          source={`article:${route.slug}`}
          excludeArticleId={route.article.id}
          excludeHeroImage={heroImage}
          highlightCategoryId={categoryId}
          highlightCategoryName={shortCategory}
          highlightCategoryHref={categoryPath}
        />
      </div>
    </main>
  )
}
