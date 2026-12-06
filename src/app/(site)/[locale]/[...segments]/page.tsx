import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { ArticleContent } from '@/components/ArticleContent'
import { ContactForm } from '@/components/ContactForm'
import {
  formatDateByLocale,
  formatSeoTitle,
  getCoverForArticle,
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

  // Article View
  const categoryObj =
    typeof route.article.category === 'object' && route.article.category ? route.article.category : null
  const category = categoryObj ? String(categoryObj.name ?? 'PratiGuide') : 'PratiGuide'
  const categorySlug = categoryObj?.slug ? String(categoryObj.slug) : undefined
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
  const factCheckedDisplay = route.article.lastFactCheckedAt
    ? formatDateByLocale(route.article.lastFactCheckedAt, route.locale, false)
    : null
  const canonicalUrl = `${base}/${route.locale}/${route.slug}`
  const categoryUrl = `${base}${categoryPath}`
  const absoluteHero = heroImage.startsWith('http') ? heroImage : `${base}${heroImage}`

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
    <main className="article-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />
      <div className="article-breadcrumbs site-container" aria-label="Breadcrumb">
        <a href={`/${route.locale}`}>{copy.home}</a>
        <span>/</span>
        <a href={categoryPath}>{category}</a>
        <span>/</span>
        <span>{route.article.title}</span>
      </div>

      <article>
        <header className="article-hero site-container">
          <img alt={heroAlt} className="article-hero-image" src={heroImage} width={1600} height={900} />
          <div className="article-hero-shade" />
          <div className="article-hero-copy">
            <div className="article-meta">
              <span className="article-category">{category}</span>
              <span>
                {copy.publishedOn} {publishedDisplay}
              </span>
              {factCheckedDisplay ? (
                <span>
                  {copy.verifiedOn} {factCheckedDisplay}
                </span>
              ) : null}
              <a href={`/${route.locale}/${copy.pages.about}`}>{authorName}</a>
            </div>
            <h1>{route.article.title}</h1>
            {route.article.excerpt ? <p>{route.article.excerpt}</p> : null}
          </div>
        </header>

        <div className="article-layout site-container">
          <div className="article-main">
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
          </div>

          <aside className="article-sidebar">
            <section className="sidebar-card article-summary-card">
              <span className="section-kicker">{copy.onThisPage}</span>
              <h2>{copy.practicalGuide}</h2>
              <p>{copy.practicalGuideDesc}</p>
              <a href={`/${route.locale}/ferramentas`}>{copy.tools} →</a>
            </section>

            <section className="sidebar-card">
              <span className="section-kicker">{copy.categoryLabel}</span>
              <h2>{category}</h2>
              <a href={categoryPath}>{copy.viewCategoryGuides}</a>
            </section>

            <section className="sidebar-newsletter">
              <span>{copy.newsletter} PratiGuide</span>
              <h2>{copy.newsletterTitle}</h2>
              <p>{copy.newsletterDesc}</p>
              <a href={`/${route.locale}/newsletter`}>{copy.newsletterCta}</a>
            </section>
          </aside>
        </div>
      </article>
    </main>
  )
}
