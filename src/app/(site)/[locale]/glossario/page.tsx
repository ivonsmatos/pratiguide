import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { PortalSidebar } from '@/components/PortalSidebar'
import { formatSeoTitle, getSiteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

type Locale = 'pt' | 'en' | 'es'

const glossaryCopy: Record<
  Locale,
  {
    home: string
    kicker: string
    title: string
    description: string
    emptyTitle: string
    emptyBody: string
    allGuides: string
    doNotTranslate: string
  }
> = {
  pt: {
    home: 'Início',
    kicker: 'Entidades e termos oficiais',
    title: 'Glossário técnico do PratiGuide',
    description:
      'Termos técnicos e entidades usadas nos guias práticos do portal, com nomenclatura padronizada para leitura humana e tradução automática consistente.',
    emptyTitle: 'Glossário em preparação',
    emptyBody: 'Os verbetes oficiais do glossário serão publicados junto aos guias de cada nicho.',
    allGuides: 'Explorar todos os guias',
    doNotTranslate: 'Termo preservado em todos os idiomas',
  },
  en: {
    home: 'Home',
    kicker: 'Official entities and terms',
    title: 'PratiGuide Technical Glossary',
    description:
      'Technical terms and entities used across PratiGuide tutorials, kept consistent across Portuguese, English, and Spanish.',
    emptyTitle: 'Glossary in progress',
    emptyBody: 'Official glossary entries will be published alongside each niche guide.',
    allGuides: 'Browse all guides',
    doNotTranslate: 'Preserved term across locales',
  },
  es: {
    home: 'Inicio',
    kicker: 'Entidades y términos oficiales',
    title: 'Glosario técnico de PratiGuide',
    description:
      'Términos técnicos y entidades usadas en las guías prácticas del portal, con nomenclatura uniforme en los tres idiomas.',
    emptyTitle: 'Glosario en preparación',
    emptyBody: 'Las entradas oficiales del glosario se publicarán junto a las guías de cada nicho.',
    allGuides: 'Explorar todas las guías',
    doNotTranslate: 'Término preservado en todos los idiomas',
  },
}

function slugifyTerm(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

type Args = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!['pt', 'en', 'es'].includes(locale)) return {}
  const safeLocale = locale as Locale
  const copy = glossaryCopy[safeLocale]
  const payload = await getPayload({ config: configPromise })
  const glossary = await payload.find({
    collection: 'glossary',
    limit: 1,
    depth: 0,
  })

  const base = getSiteUrl()
  return {
    title: formatSeoTitle(copy.title),
    description: copy.description,
    alternates: {
      canonical: `${base}/${safeLocale}/glossario`,
      languages: {
        pt: `${base}/pt/glossario`,
        en: `${base}/en/glossario`,
        es: `${base}/es/glossario`,
        'x-default': `${base}/pt/glossario`,
      },
    },
    robots: glossary.totalDocs === 0 ? { index: false, follow: true } : undefined,
  }
}

export default async function GlossaryPage({ params }: Args) {
  const { locale } = await params
  if (!['pt', 'en', 'es'].includes(locale)) notFound()
  const safeLocale = locale as Locale
  const copy = glossaryCopy[safeLocale]
  const base = getSiteUrl()
  const canonicalUrl = new URL(`/${safeLocale}/glossario`, base).toString()

  const payload = await getPayload({ config: configPromise })
  const glossary = await payload.find({
    collection: 'glossary',
    limit: 500,
    pagination: false,
    sort: 'term',
    depth: 0,
  })

  const mappedTerms = glossary.docs.map((item) => {
    const displayTerm =
      safeLocale === 'en' && item.en
        ? String(item.en)
        : safeLocale === 'es' && item.es
          ? String(item.es)
          : String(item.term)
    const normalizedFirst = displayTerm
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .charAt(0)
      .toUpperCase()
    const letter = /[A-Z]/.test(normalizedFirst) ? normalizedFirst : '#'
    return {
      id: item.id,
      anchor: slugifyTerm(String(item.term)),
      displayTerm,
      note: item.note ? String(item.note) : '',
      doNotTranslate: Boolean(item.doNotTranslate),
      letter,
    }
  })

  const lettersPresent = Array.from(new Set(mappedTerms.map((t) => t.letter))).sort()

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTermSet',
      name: copy.title,
      description: copy.description,
      url: canonicalUrl,
      inLanguage: safeLocale,
      hasDefinedTerm: mappedTerms.map((item) => ({
        '@type': 'DefinedTerm',
        name: item.displayTerm,
        description: item.note || item.displayTerm,
        url: `${canonicalUrl}#${item.anchor}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'PratiGuide',
          item: new URL(`/${safeLocale}`, base).toString(),
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: copy.title,
          item: canonicalUrl,
        },
      ],
    },
  ]

  return (
    <main className="nxp-inner-page">
      <script
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        type="application/ld+json"
      />

      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{copy.title}</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${safeLocale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.title}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          <div className="nxp-cat-intro">
            <p>{copy.description}</p>
          </div>

          {lettersPresent.length ? (
            <nav className="nxp-alpha-bar" aria-label="Índice alfabético">
              {lettersPresent.map((letter) => (
                <a href={`#letra-${letter}`} key={letter}>
                  {letter}
                </a>
              ))}
            </nav>
          ) : null}

          {mappedTerms.length ? (
            <div className="nxp-glossary-groups">
              {lettersPresent.map((letter) => (
                <section className="nxp-glossary-group" id={`letra-${letter}`} key={`grp-${letter}`}>
                  <h2 className="nxp-glossary-letter">{letter}</h2>
                  <div className="nxp-glossary-grid">
                    {mappedTerms
                      .filter((t) => t.letter === letter)
                      .map((item) => (
                        <article className="nxp-glossary-card" id={item.anchor} key={item.id}>
                          {item.doNotTranslate ? (
                            <span className="nxp-tag-soft">{copy.doNotTranslate}</span>
                          ) : null}
                          <h3>{item.displayTerm}</h3>
                          {item.note ? <p>{item.note}</p> : null}
                        </article>
                      ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <h2>{copy.emptyTitle}</h2>
              <p>{copy.emptyBody}</p>
              <p>
                <a href={`/${safeLocale}/busca`}>{copy.allGuides} →</a>
              </p>
            </div>
          )}
        </div>

        <PortalSidebar locale={safeLocale} source="glossary" />
      </div>
    </main>
  )
}
