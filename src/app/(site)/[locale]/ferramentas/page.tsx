import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { formatSeoTitle, getSiteUrl, isLocale, uiCopy } from '@/lib/site'
import { TOOLS_CATALOG } from '@/lib/toolsCatalog'

type Args = { params: Promise<{ locale: string }> }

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

  return (
    <main className="search-page site-container">
      <div className="article-breadcrumbs" aria-label="Breadcrumb">
        <a href={`/${locale}`}>{copy.home}</a>
        <span>/</span>
        <span>{copy.tools}</span>
      </div>
      <header>
        <span className="section-kicker">{copy.tools}</span>
        <h1>{copy.tools} gratuitas do PratiGuide</h1>
        <p className="hub-description">
          Um artigo responde e uma ferramenta ajuda a decidir na hora. Todas as ferramentas abaixo rodam direto no navegador, sem cadastro obrigatório.
        </p>
      </header>
      <div className="search-results">
        {TOOLS_CATALOG.map((tool) => (
          <article key={tool.slug}>
            <span>{copy.tools}</span>
            <h2>
              <a href={`/${locale}/ferramentas/${tool.slug}`}>{tool.name[locale]}</a>
            </h2>
            <p>{tool.summary[locale]}</p>
          </article>
        ))}
      </div>
    </main>
  )
}
