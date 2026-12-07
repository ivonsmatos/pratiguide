import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortalSidebar } from '@/components/PortalSidebar'
import { InteractiveToolClient } from '@/components/tools/InteractiveToolClient'
import { TOOLS_CATALOG } from '@/lib/toolsCatalog'
import { formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ locale: string; slug: string }> }

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const tool = TOOLS_CATALOG.find((item) => item.slug === slug)
  if (!tool) return {}
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(tool.name[locale]),
    description: tool.summary[locale],
    alternates: {
      canonical: `${base}/${locale}/ferramentas/${tool.slug}`,
      languages: {
        pt: `${base}/pt/ferramentas/${tool.slug}`,
        en: `${base}/en/ferramentas/${tool.slug}`,
        es: `${base}/es/ferramentas/${tool.slug}`,
        'x-default': `${base}/pt/ferramentas/${tool.slug}`,
      },
    },
  }
}

export default async function ToolDetailPage({ params }: Args) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const tool = TOOLS_CATALOG.find((item) => item.slug === slug)
  if (!tool) notFound()

  const copy = uiCopy[locale]
  const base = getSiteUrl()
  const canonicalUrl = `${base}/${locale}/ferramentas/${tool.slug}`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: tool.name[locale],
      description: tool.summary[locale],
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      url: canonicalUrl,
      inLanguage: locale,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${locale}` },
        { '@type': 'ListItem', position: 2, name: copy.tools, item: `${base}/${locale}/ferramentas` },
        { '@type': 'ListItem', position: 3, name: tool.name[locale], item: canonicalUrl },
      ],
    },
  ]

  return (
    <main className="nxp-inner-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{tool.name[locale]}</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <a href={`/${locale}/ferramentas`}>{copy.tools}</a>
            <span>/</span>
            <span className="current">{tool.name[locale]}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          <div className="nxp-cat-intro">
            <p>{tool.summary[locale]}</p>
          </div>

          <section className="direct-answer" aria-label={copy.directAnswer}>
            <span className="section-kicker">{copy.directAnswer}</span>
            <p>{tool.directAnswer[locale]}</p>
          </section>

          <InteractiveToolClient type={tool.type} locale={locale} />

          <section className="callout callout-info" style={{ marginTop: 32 }}>
            <strong>Próximo passo:</strong>{' '}
            <a href={`/${locale}/${tool.relatedSlug}`}>{tool.relatedLabel[locale]} →</a>
          </section>
        </div>

        <PortalSidebar locale={locale} source={`tool:${tool.slug}`} />
      </div>
    </main>
  )
}
