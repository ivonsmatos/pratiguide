import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { getLocalizedContentPath } from '@/lib/localizedPath'
import { notFound, permanentRedirect } from 'next/navigation'
import { InteractiveToolClient } from '@/components/tools/InteractiveToolClient'
import { ToolAnalyticsBoundary } from '@/components/tools/ToolAnalyticsBoundary'
import { AffiliateRecommendations } from '@/components/AffiliateRecommendations'
import { loadAffiliateCatalog } from '@/lib/affiliateCatalog'
import { getAffiliateRuntimeConfig } from '@/lib/affiliateConfig'
import { TOOLS_CATALOG } from '@/lib/toolsCatalog'
import { formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'

export const revalidate = 300

type Args = {
  params: Promise<{ locale: string; slug: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const tool = TOOLS_CATALOG.find((item) => item.slug === slug)
  if (!tool) return {}
  const base = getSiteUrl()
  if (slug === 'calculadora-nas-raid') {
    return { alternates: { canonical: `${base}/${locale}/${locale === 'en' ? 'nas-raid-calculator' : slug}` } }
  }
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

export default async function ToolDetailPage({ params, searchParams }: Args) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  if (slug === 'calculadora-nas-raid') {
    const targetSlug = locale === 'en' ? 'nas-raid-calculator' : 'calculadora-nas-raid'
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(await searchParams ?? {})) {
      for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item)
    }
    permanentRedirect(`/${locale}/${targetSlug}${query.size ? `?${query}` : ''}`)
  }
  const tool = TOOLS_CATALOG.find((item) => item.slug === slug)
  if (!tool) notFound()

  const copy = uiCopy[locale]
  const base = getSiteUrl()
  const canonicalUrl = `${base}/${locale}/ferramentas/${tool.slug}`
  const payload = await getPayload({ config: configPromise })
  const relatedPath = await getLocalizedContentPath(payload, 'pt', locale, [tool.relatedSlug])
  const affiliateConfig = getAffiliateRuntimeConfig()
  const affiliateProducts = await loadAffiliateCatalog(payload)
  const affiliateToolIdMap: Record<string, string> = {
    'consumo-homelab': 'homelab-power',
    'backup-321': 'backup-321',
    'dimensionamento-nobreak': 'ups-sizing',
    'rede-zigbee': 'zigbee-mesh',
  }
  const affiliateToolId = affiliateToolIdMap[tool.slug]
  const nextLabel = locale === 'en' ? 'Next step:' : locale === 'es' ? 'Próximo paso:' : 'Próximo passo:'
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: tool.name[locale],
      description: tool.summary[locale],
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: locale === 'pt' ? 'BRL' : 'USD',
      },
      url: canonicalUrl,
      inLanguage: locale === 'pt' ? 'pt-BR' : locale,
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
    <main className="pg-tool-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      <div className="pg-tool-shell">
        <header className="pg-tool-hero">
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <a href={`/${locale}/ferramentas`}>{copy.tools}</a>
            <span>/</span>
            <span className="current">{tool.name[locale]}</span>
          </nav>
          <span className="pg-tool-kicker">{copy.tools}</span>
          <h1>{tool.name[locale]}</h1>
          <p className="pg-tool-hero-sub">{tool.directAnswer[locale]}</p>
        </header>

        <ToolAnalyticsBoundary
          toolId={tool.slug}
          locale={locale}
          category={tool.type === 'comparator' ? 'automation' : 'security'}
        >
          <InteractiveToolClient type={tool.type} locale={locale} />
        </ToolAnalyticsBoundary>

        {affiliateToolId ? (
          <AffiliateRecommendations
            locale={locale}
            products={affiliateProducts}
            tags={affiliateConfig.tags}
            enabled={affiliateConfig.enabled}
            enabledGlobalMarkets={affiliateConfig.enabledGlobalMarkets}
            mode="tool-result"
            placement={`tool_${affiliateToolId}_result`}
            toolId={affiliateToolId}
            maxItems={3}
          />
        ) : null}

        {relatedPath !== `/${locale}` ? <section
          className="pg-tool-card"
          style={{ marginTop: 24, background: 'var(--pg-tool-teal-tint)', borderColor: '#bfe0d8' }}
        >
          <strong style={{ color: 'var(--pg-tool-teal-dark)' }}>{nextLabel}</strong>{' '}
          <a href={relatedPath} style={{ color: 'var(--pg-tool-teal-dark)', fontWeight: 700 }}>
            {tool.relatedLabel[locale]} →
          </a>
        </section> : null}
      </div>
    </main>
  )
}
