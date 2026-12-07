import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortalSidebar } from '@/components/PortalSidebar'
import { formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'
import { TOOLS_CATALOG } from '@/lib/toolsCatalog'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ locale: string }> }

const TOOL_COVERS: Record<string, { src: string; badge: string }> = {
  'calculadora-nas-raid': {
    src: '/images/covers/homelab-nas-raid.jpg',
    badge: 'Homelab',
  },
  'comparador-zigbee': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    badge: 'Automação',
  },
  'checklist-seguranca-homelab': {
    src: '/images/covers/security-passwords-2fa.jpg',
    badge: 'Segurança',
  },
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(`${copy.tools} gratuitas para homelab e casa local`),
    description:
      'Use gratuitamente a Calculadora de NAS e RAID, o Comparador Zigbee e o Gerador de Checklist de Segurança do PratiGuide, sem cadastro.',
    alternates: {
      canonical: `${base}/${locale}/ferramentas`,
      languages: {
        pt: `${base}/pt/ferramentas`,
        en: `${base}/en/ferramentas`,
        es: `${base}/es/ferramentas`,
        'x-default': `${base}/pt/ferramentas`,
      },
    },
  }
}

export default async function ToolsIndexPage({ params }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = uiCopy[locale]
  const openLabel =
    locale === 'en' ? 'Open tool' : locale === 'es' ? 'Abrir herramienta' : 'Abrir ferramenta'

  return (
    <main className="nxp-inner-page">
      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{copy.tools} gratuitas do PratiGuide</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.tools}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          <div className="nxp-cat-intro">
            <p>
              Um artigo responde e uma ferramenta ajuda a decidir na hora. Todas as ferramentas abaixo rodam direto no navegador, sem cadastro obrigatório.
            </p>
          </div>

          <div className="nxp-box-grid">
            {TOOLS_CATALOG.map((tool) => {
              const visual = TOOL_COVERS[tool.slug] ?? {
                src: '/images/covers/homelab-server.jpg',
                badge: copy.tools,
              }
              return (
                <article className="nxp-box-card" key={tool.slug}>
                  <a className="nxp-box-thumb" href={`/${locale}/ferramentas/${tool.slug}`}>
                    <img src={visual.src} alt={tool.name[locale]} width={520} height={325} />
                  </a>
                  <div className="nxp-box-details">
                    <div className="nxp-box-meta">
                      <span className="nxp-tag-soft">{visual.badge}</span>
                      <span className="nxp-box-author">{copy.tools}</span>
                    </div>
                    <h2>
                      <a href={`/${locale}/ferramentas/${tool.slug}`}>{tool.name[locale]}</a>
                    </h2>
                    <p>{tool.summary[locale]}</p>
                    <a
                      className="nxp-btn-primary nxp-box-cta"
                      href={`/${locale}/ferramentas/${tool.slug}`}
                    >
                      {openLabel}
                    </a>
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        <PortalSidebar locale={locale} source="tools-index" compact hideToolsPromo />
      </div>
    </main>
  )
}
