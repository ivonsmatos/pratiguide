import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'
import { TOOLS_CATALOG } from '@/lib/toolsCatalog'

export const revalidate = 86400

type Args = { params: Promise<{ locale: string }> }

const TOOL_BADGES: Record<string, { pt: string; en: string; es: string }> = {
  'calculadora-nas-raid': { pt: 'Homelab / NAS', en: 'Homelab / NAS', es: 'Homelab / NAS' },
  'comparador-zigbee': { pt: 'Automação Local', en: 'Local Smart Home', es: 'Automatización Local' },
  'checklist-seguranca-homelab': { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(`${copy.tools} gratuitas para homelab e casa local`),
    description:
      locale === 'en'
        ? 'Free browser-only PratiGuide tools: NAS/RAID calculator, Zigbee comparator and security checklist with zero sign-up.'
        : locale === 'es'
          ? 'Herramientas gratuitas de PratiGuide en el navegador: calculadora NAS/RAID, comparador Zigbee y checklist de seguridad sin registro.'
          : 'Use gratuitamente a Calculadora de NAS e RAID, o Comparador Zigbee e o Gerador de Checklist de Segurança do PratiGuide, sem cadastro.',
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
  const introText =
    locale === 'en'
      ? 'Every tool runs 100% in your browser with zero sign-up, instant visual comparison, shareable parameters and copyable summaries.'
      : locale === 'es'
        ? 'Todas las herramientas funcionan 100% en su navegador sin registro, con comparativa visual inmediata y resúmenes copiables.'
        : 'Todas as ferramentas rodam 100% no navegador, sem cadastro, com comparativo visual imediato e resumo pronto para copiar.'

  return (
    <main className="pg-tool-page">
      <div className="pg-tool-shell">
        <header className="pg-tool-hero">
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.tools}</span>
          </nav>
          <span className="pg-tool-kicker">100% Browser / Free</span>
          <h1>
            {copy.tools} <span className="pg-tool-hero-accent">PratiGuide</span>
          </h1>
          <p className="pg-tool-hero-sub">{introText}</p>
        </header>

        <div className="pg-hub-grid">
          {TOOLS_CATALOG.map((tool) => {
            const badge = TOOL_BADGES[tool.slug]?.[locale] ?? copy.tools
            return (
              <article className="pg-hub-card" key={tool.slug}>
                <div>
                  <span className="pg-badge pg-badge-teal-soft">{badge}</span>
                  <h2>{tool.name[locale]}</h2>
                  <p>{tool.summary[locale]}</p>
                </div>
                <a className="pg-btn-teal" href={`/${locale}/ferramentas/${tool.slug}`}>
                  {openLabel} →
                </a>
              </article>
            )
          })}
        </div>
      </div>
    </main>
  )
}
