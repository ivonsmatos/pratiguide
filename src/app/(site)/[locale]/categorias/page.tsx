import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload, type Where } from 'payload'
import { PortalSidebar } from '@/components/PortalSidebar'
import {
  formatSeoTitle,
  getCategoryTagClass,
  getNicheCoverPool,
  getShortCategoryLabel,
  getSiteUrl,
  isLocale,
  type Locale,
  uiCopy,
} from '@/lib/site'

export const revalidate = 300

type Args = {
  params: Promise<{ locale: string }>
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  const title =
    locale === 'en'
      ? 'All Categories and Series'
      : locale === 'es'
        ? 'Todas las categorías y series'
        : 'Todas as categorias e séries'
  const description =
    locale === 'en'
      ? 'Browse all PratiGuide topics and practical guide series across homelab, local smart home, security, repair, mobility, energy, AI, gardening and more.'
      : locale === 'es'
        ? 'Explore todas las categorías y series prácticas de PratiGuide: homelab, automatización local, seguridad, hogar, movilidad, energía, IA y más.'
        : 'Explore todas as categorias e séries práticas do PratiGuide: homelab, automação local, segurança, reparos, mobilidade, energia, IA, horta e muito mais.'

  return {
    title: formatSeoTitle(title),
    description,
    alternates: {
      canonical: `${base}/${locale}/categorias`,
      languages: {
        pt: `${base}/pt/categorias`,
        en: `${base}/en/categorias`,
        es: `${base}/es/categorias`,
        'x-default': `${base}/pt/categorias`,
      },
    },
    openGraph: {
      title: `${title} | ${copy.categories}`,
      description,
      url: `${base}/${locale}/categorias`,
      type: 'website',
    },
  }
}

export default async function CategoriesIndexPage({ params }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const safeLocale: Locale = locale
  const copy = uiCopy[safeLocale]
  const base = getSiteUrl()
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

  const [categoriesRes, articlesRes] = await Promise.all([
    payload.find({
      collection: 'categories',
      locale: safeLocale,
      sort: 'order',
      limit: 100,
      pagination: false,
      depth: 0,
      select: {
        name: true,
        slug: true,
        description: true,
        isSeries: true,
        order: true,
      },
    }),
    payload.find({
      collection: 'articles',
      locale: safeLocale,
      where: publishedInLocaleWhere,
      limit: 2000,
      pagination: false,
      depth: 0,
      select: {
        category: true,
        title: true,
        slug: true,
      },
    }),
  ])

  const countByCatId = new Map<string, number>()
  for (const art of articlesRes.docs) {
    if (!art.title || !art.slug) continue
    const cid = typeof art.category === 'object' && art.category ? art.category.id : art.category
    if (cid !== null && cid !== undefined) {
      const key = String(cid)
      countByCatId.set(key, (countByCatId.get(key) ?? 0) + 1)
    }
  }

  const categories = categoriesRes.docs
    .filter((cat) => Boolean(cat.slug && cat.name))
    .map((cat) => {
      const slug = String(cat.slug)
      const name = String(cat.name)
      const count = countByCatId.get(String(cat.id)) ?? 0
      const pool = getNicheCoverPool(slug)
      return {
        id: cat.id,
        slug,
        name,
        shortName: getShortCategoryLabel(slug, name, safeLocale),
        description: cat.description ? String(cat.description) : '',
        isSeries: Boolean(cat.isSeries),
        count,
        image: pool[0].src,
        imageAlt: pool[0].alt,
        tagClass: getCategoryTagClass(slug),
      }
    })
    .filter((cat) => cat.count > 0)

  const heading =
    safeLocale === 'en'
      ? 'All Categories'
      : safeLocale === 'es'
        ? 'Todas las categorías'
        : 'Todas as categorias'
  const intro =
    safeLocale === 'en'
      ? `${categories.length} active categories and practical series with step-by-step guides, sources and direct answers.`
      : safeLocale === 'es'
        ? `${categories.length} categorías y series activas con guías paso a paso, fuentes y respuesta directa.`
        : `${categories.length} categorias e séries ativas com guias passo a passo, fontes oficiais e resposta direta.`
  const openLabel =
    safeLocale === 'en' ? 'Open category' : safeLocale === 'es' ? 'Ver categoría' : 'Abrir categoria'

  const canonicalUrl = `${base}/${safeLocale}/categorias`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: heading,
      description: intro,
      url: canonicalUrl,
      inLanguage: safeLocale,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${safeLocale}` },
        { '@type': 'ListItem', position: 2, name: copy.categories, item: canonicalUrl },
      ],
    },
  ]

  return (
    <main className="nxp-inner-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{heading}</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${safeLocale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.categories}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          <div className="nxp-cat-intro">
            <p>{intro}</p>
          </div>

          <div className="nxp-box-grid">
            {categories.map((cat) => (
              <article className="nxp-box-card" key={cat.slug}>
                <a className="nxp-box-thumb" href={`/${safeLocale}/${cat.slug}`}>
                  <img src={cat.image} alt={cat.imageAlt} width={520} height={325} />
                </a>
                <div className="nxp-box-details">
                  <div className="nxp-box-meta">
                    <span className={`nxp-tag nxp-tag-inline ${cat.tagClass}`}>{cat.shortName}</span>
                    <span className="nxp-box-author">{copy.articleCount(cat.count)}</span>
                  </div>
                  <h2>
                    <a href={`/${safeLocale}/${cat.slug}`}>{cat.name}</a>
                  </h2>
                  {cat.description ? <p>{cat.description}</p> : null}
                  <a className="nxp-read-more" href={`/${safeLocale}/${cat.slug}`}>
                    {openLabel} →
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>

        <PortalSidebar locale={safeLocale} source="categories-index" />
      </div>
    </main>
  )
}
