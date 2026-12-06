import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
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

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTermSet',
      name: copy.title,
      description: copy.description,
      url: canonicalUrl,
      inLanguage: safeLocale,
      hasDefinedTerm: glossary.docs.map((item) => {
        const displayTerm =
          safeLocale === 'en' && item.en
            ? String(item.en)
            : safeLocale === 'es' && item.es
              ? String(item.es)
              : String(item.term)
        return {
          '@type': 'DefinedTerm',
          name: displayTerm,
          description: item.note ? String(item.note) : displayTerm,
          url: `${canonicalUrl}#${slugifyTerm(String(item.term))}`,
        }
      }),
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
    <main className="search-page site-container">
      <script
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        type="application/ld+json"
      />
      <div className="article-breadcrumbs" aria-label="Breadcrumb">
        <a href={`/${safeLocale}`}>{copy.home}</a>
        <span>/</span>
        <span>{copy.title}</span>
      </div>
      <header>
        <span className="section-kicker">{copy.kicker}</span>
        <h1>{copy.title}</h1>
        <p className="hub-description">{copy.description}</p>
      </header>
      <div className="search-results">
        {glossary.docs.length ? (
          glossary.docs.map((item) => {
            const anchor = slugifyTerm(String(item.term))
            const displayTerm =
              safeLocale === 'en' && item.en
                ? String(item.en)
                : safeLocale === 'es' && item.es
                  ? String(item.es)
                  : String(item.term)
            return (
              <article id={anchor} key={item.id}>
                {item.doNotTranslate ? <span>{copy.doNotTranslate}</span> : null}
                <h2>{displayTerm}</h2>
                {item.note ? <p>{String(item.note)}</p> : null}
              </article>
            )
          })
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
    </main>
  )
}
