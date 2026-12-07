import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { ArticleContent } from '@/components/ArticleContent'
import { ContactForm } from '@/components/ContactForm'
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

export const dynamic = 'force-dynamic'

type StructuredBlock = {
  blockType?: string
  items?: Array<Record<string, unknown>>
  title?: string | null
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

type Args = {
  params: Promise<{ locale: string; segments: string[] }>
  searchParams?: Promise<{ sent?: string; error?: string }>
}

async function resolveRoute(params: Awaited<Args['params']>) {
  if (!isLocale(params.locale)) return null
  const locale: Locale = params.locale

  const segments = params.segments
  if (segments.length !== 1 && segments.length !== 2) return null

  const slug = segments.at(-1)
  if (!slug) return null

  const payload = await getPayload({ config: configPromise })

  // 1. Check published Articles
  const articleResult = await payload.find({
    collection: 'articles',
    locale,
    where: {
      and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }],
    },
    depth: 1,
    limit: 1,
  })

  if (articleResult.docs[0]) {
    const article = articleResult.docs[0]
    // Fetch localized slugs for hreflang alternates
    const statuses =
      article.translationStatus && typeof article.translationStatus === 'object'
        ? (article.translationStatus as Record<string, string>)
        : {}
    const alternates: Record<string, string> = {}
    const ptDoc =
      locale === 'pt'
        ? article
        : await payload.findByID({ collection: 'articles', id: article.id, locale: 'pt', depth: 0 }).catch(() => null)
    if (ptDoc?.slug) {
      alternates.pt = `/${'pt'}/${ptDoc.slug}`
      alternates['x-default'] = `/${'pt'}/${ptDoc.slug}`
    }
    for (const target of ['en', 'es'] as const) {
      if (statuses[target] === 'published') {
        const locDoc =
          locale === target
            ? article
            : await payload.findByID({ collection: 'articles', id: article.id, locale: target, depth: 0 }).catch(() => null)
        if (locDoc?.slug) alternates[target] = `/${target}/${locDoc.slug}`
      }
    }

    return {
      kind: 'article' as const,
      article,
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
        locale,
        isLegacyUrl: false,
        slug,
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
          and: [{ category: { equals: category.id } }, { _status: { equals: 'published' } }],
        },
        depth: 0,
        limit: 200,
        sort: '-publishedAt',
      })

      return {
        kind: 'category' as const,
        category,
        articles: articlesInCategory.docs,
        locale,
        isLegacyUrl: isLegacyCategoryPrefix,
        slug: String(category.slug),
      }
    }
  }

  // 4. Check Redirects collection before returning 404
  const fullPath = `/${locale}/${segments.join('/')}`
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
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const route = await resolveRoute(await params)
  if (!route || route.isLegacyUrl || route.kind === 'redirect') return {}
  const base = getSiteUrl()

  if (route.kind === 'category') {
    const description =
      route.category.description ??
      `Guias práticos de ${String(route.category.name)} no PratiGuide.`
    const canonical = `${base}/${route.locale}/${route.slug}`
    return {
      title: formatSeoTitle(String(route.category.name)),
      description,
      alternates: { canonical },
      openGraph: { title: String(route.category.name), description, url: canonical, type: 'website' },
      robots: route.articles.length === 0 ? { index: false, follow: true } : undefined,
    }
  }

  if (route.kind === 'page') {
    const metaTitle = route.page.seo?.metaTitle ?? route.page.title
    const metaDesc = route.page.seo?.metaDescription ?? route.page.answer?.directAnswer ?? ''
    const canonical = `${base}/${route.locale}/${route.slug}`
    return {
      title: formatSeoTitle(String(metaTitle)),
      description: String(metaDesc),
      alternates: { canonical },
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
    robots: route.article.seo?.noIndex ? { index: false, follow: true } : undefined,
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

  if (route.kind === 'page') {
    const query = searchParams ? await searchParams : {}
    const canonicalUrl = `${base}/${route.locale}/${route.slug}`
    const isAbout = ['sobre', 'about', 'sobre-nosotros'].includes(route.slug)
    const isContact = ['contato', 'contact', 'contacto'].includes(route.slug)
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
      <main className="search-page site-container">
        <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />
        <div className="article-breadcrumbs" aria-label="Breadcrumb">
          <a href={`/${route.locale}`}>{copy.home}</a>
          <span>/</span>
          <span>{route.page.title}</span>
        </div>
        <article className="institutional-article">
          <header>
            <span className="section-kicker">{copy.institutional}</span>
            <h1>{route.page.title}</h1>
          </header>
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
            />
          ) : null}
        </article>
      </main>
    )
  }

  if (route.kind === 'category') {
    const canonicalUrl = `${base}/${route.locale}/${route.slug}`
    const categoryName = String(route.category.name)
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

    return (
      <main className="search-page site-container">
        <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />
        <div className="article-breadcrumbs" aria-label="Breadcrumb">
          <a href={`/${route.locale}`}>{copy.home}</a>
          <span>/</span>
          <span>{categoryName}</span>
        </div>
        <header>
          <span className="section-kicker">{copy.categoryKicker}</span>
          <h1>{categoryName}</h1>
          <p className="hub-description">{categoryDescription}</p>
          <div className="hub-meta">
            <span>{copy.articleCount(route.articles.length)}</span>
            <a href={`/${route.locale}/glossario`}>{copy.glossary} →</a>
            <a href={`/${route.locale}/ferramentas`}>{copy.tools} →</a>
            <a href={`/${route.locale}/busca`}>{copy.allGuides} →</a>
          </div>
        </header>
        <div className="search-results">
          {route.articles.length ? (
            route.articles.map((article) => (
              <article key={article.id}>
                <span>
                  {categoryName} • {formatDateByLocale(article.publishedAt ?? article.createdAt, route.locale, true)}
                </span>
                <h2>
                  <a href={`/${route.locale}/${article.slug}`}>{article.title}</a>
                </h2>
                {article.excerpt ? <p>{article.excerpt}</p> : null}
              </article>
            ))
          ) : (
            <div className="empty-results">
              <h2>{copy.emptyCategory}</h2>
              <p>
                <a href={`/${route.locale}/busca`}>{copy.allGuides}</a>
              </p>
            </div>
          )}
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

  const [sameCategoryRes, recentSidebarRes, allCategoriesRes] = await Promise.all([
    categoryId
      ? payload.find({
          collection: 'articles',
          locale: route.locale,
          where: {
            and: [
              { category: { equals: categoryId } },
              { _status: { equals: 'published' } },
              { id: { not_equals: route.article.id } },
            ],
          },
          depth: 1,
          limit: 20,
          sort: 'publishedAt',
        })
      : Promise.resolve({ docs: [] }),
    payload.find({
      collection: 'articles',
      locale: route.locale,
      where: {
        and: [{ _status: { equals: 'published' } }, { id: { not_equals: route.article.id } }],
      },
      depth: 1,
      limit: 6,
      sort: '-publishedAt',
    }),
    payload.find({
      collection: 'categories',
      locale: route.locale,
      limit: 12,
      sort: 'order',
      depth: 0,
    }),
  ])

  const featuredSet = new Set(EDITORIAL_FEATURED_SLUGS)
  const mapCard = (doc: (typeof recentSidebarRes.docs)[number]) => {
    const cObj = typeof doc.category === 'object' && doc.category ? doc.category : null
    const cSlug = cObj?.slug ? String(cObj.slug) : categorySlug
    const cName = cObj?.name ? String(cObj.name) : category
    const cCover = getCoverForArticle({
      title: doc.title,
      slug: doc.slug,
      categorySlug: cSlug,
      categoryName: cName,
      locale: route.locale,
    })
    const img =
      typeof doc.heroImage === 'object' && doc.heroImage?.url
        ? String(doc.heroImage.url)
        : cCover.src
    const aObj = typeof doc.author === 'object' && doc.author ? doc.author : null
    return {
      id: doc.id,
      slug: String(doc.slug ?? doc.id),
      title: String(doc.title ?? ''),
      categorySlug: cSlug,
      shortCategory: getShortCategoryLabel(cSlug, cName, route.locale),
      date: formatDateByLocale(doc.publishedAt ?? doc.createdAt, route.locale, true),
      author: aObj?.name ? String(aObj.name) : copy.authorTeam,
      image: img,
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
  const sidebarOverlayPosts = dedupeCards(sameCatMapped.slice(3, 6), heroImage)
  const prevPost = sameCatMapped[0] ?? null
  const nextPost = sameCatMapped[1] ?? null
  const sidebarRecentPosts = dedupeCards(
    recentSidebarRes.docs.filter((d) => Boolean(d.title && d.slug)).slice(0, 4).map(mapCard),
  )
  const sidebarCategoryTiles = allCategoriesRes.docs
    .filter((c) => Boolean(c.slug && c.name))
    .slice(0, 6)
    .map((c) => {
      const slug = String(c.slug)
      const pool = getNicheCoverPool(slug)
      return {
        slug,
        name: String(c.name),
        shortName: getShortCategoryLabel(slug, String(c.name), route.locale),
        href: `/${route.locale}/${slug}`,
        image: pool[0].src,
      }
    })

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
        acceptedAnswer: { '@type': 'Answer', text: String(item.answer ?? '') },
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
              <p>{route.article.answer.directAnswer}</p>
            </section>
          ) : null}

          {takeaways.length ? (
            <section className="key-takeaways" aria-labelledby="takeaways-title">
              <h2 id="takeaways-title">{copy.keyTakeaways}</h2>
              <ul>
                {takeaways.map((takeaway, index) => (
                  <li key={takeaway?.id ?? index}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <p>{takeaway?.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <ArticleContent content={route.article.content} />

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

        {/* Right Sidebar (25% / col-lg-3) matching NextPage #/blog-details */}
        <aside className="nxp-sidebar">
          {/* 1. Category 2x3 Photo Tiles */}
          <section className="nxp-sidebar-widget">
            <div className="nxp-widget-head">
              <h2>{copy.categories}</h2>
            </div>
            <div className="nxp-cat-tiles">
              {sidebarCategoryTiles.map((tile) => (
                <a className="nxp-cat-tile" href={tile.href} key={`sb-cat-${tile.slug}`}>
                  <img src={tile.image} alt={tile.name} width={240} height={160} />
                  <span className="nxp-cat-pill">{tile.shortName}</span>
                </a>
              ))}
            </div>
          </section>

          {/* 2. More from this Category (3 stacked overlay cards) */}
          {sidebarOverlayPosts.length ? (
            <section className="nxp-sidebar-widget">
              <div className="nxp-widget-head">
                <h2>{shortCategory}</h2>
                <a href={categoryPath}>{copy.allGuides}</a>
              </div>
              <div className="nxp-mini-overlay-stack">
                {sidebarOverlayPosts.map((post) => (
                  <article className="nxp-overlay-card nxp-overlay-mini" key={`sb-ov-${post.slug}`}>
                    <a className="nxp-overlay-link" href={`/${route.locale}/${post.slug}`}>
                      <img src={post.image} alt={post.imageAlt} width={400} height={240} />
                      <div className="nxp-overlay-body">
                        <div className="nxp-meta nxp-meta-light">
                          <span>
                            <ClockSvg /> {post.date}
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

          {/* 3. Tabbed Recent / Popular Widget */}
          {sidebarRecentPosts.length ? (
            <section className="nxp-sidebar-widget nxp-tab-widget">
              <div className="nxp-tab-headers">
                <span className="active">{copy.recent}</span>
                <a href={`/${route.locale}/busca`}>{copy.popular}</a>
              </div>
              <div className="nxp-compact-list nxp-tab-list">
                {sidebarRecentPosts.map((post) => (
                  <article className="nxp-compact-item" key={`sb-rec-${post.slug}`}>
                    <a className="nxp-compact-thumb" href={`/${route.locale}/${post.slug}`}>
                      <img src={post.image} alt={post.imageAlt} width={96} height={72} />
                    </a>
                    <div className="nxp-compact-copy">
                      <div className="nxp-meta">
                        <span>
                          <ClockSvg /> {post.date}
                        </span>
                      </div>
                      <h3>
                        <a href={`/${route.locale}/${post.slug}`}>{post.title}</a>
                      </h3>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* 4. Signature Blue Newsletter Card (#097bed) */}
          <section className="nxp-sidebar-widget">
            <div className="nxp-newsletter-card">
              <h2>{copy.newsletter}</h2>
              <p>{copy.newsletterDesc}</p>
              <form action="/api/newsletter" method="post">
                <input name="locale" type="hidden" value={route.locale} />
                <input name="source" type="hidden" value={`article:${route.slug}`} />
                <input name="company" type="text" className="sr-only" tabIndex={-1} autoComplete="off" />
                <label className="sr-only" htmlFor="sidebar-newsletter-email">
                  Email
                </label>
                <input
                  id="sidebar-newsletter-email"
                  name="email"
                  type="email"
                  placeholder={copy.newsletterInputPlaceholder}
                  required
                />
                <button type="submit">{copy.newsletterSubmit}</button>
              </form>
            </div>
          </section>
        </aside>
      </div>
    </main>
  )
}
