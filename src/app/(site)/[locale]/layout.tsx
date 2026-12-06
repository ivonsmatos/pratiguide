import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { formatDateByLocale, getSiteUrl, isLocale, LOCALES, type Locale, uiCopy } from '@/lib/site'
import '../../globals.css'

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const safeLocale: Locale = isLocale(locale) ? locale : 'pt'
  const copy = uiCopy[safeLocale]
  const base = getSiteUrl()
  return {
    metadataBase: new URL(base),
    title: {
      default: 'PratiGuide',
      template: '%s',
    },
    description: copy.footerTagline,
    openGraph: {
      siteName: 'PratiGuide',
      type: 'website',
      locale: safeLocale === 'pt' ? 'pt_BR' : safeLocale === 'es' ? 'es_ES' : 'en_US',
    },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const safeLocale: Locale = isLocale(locale) ? locale : 'pt'
  const copy = uiCopy[safeLocale]
  const htmlLang = safeLocale === 'pt' ? 'pt-BR' : safeLocale
  const todayLabel = formatDateByLocale(new Date(), safeLocale, true)

  const navItems = [
    { label: copy.home, href: `/${safeLocale}` },
    { label: 'Homelab', href: `/${safeLocale}/homelab-self-hosting-nas` },
    {
      label: safeLocale === 'en' ? 'Local Automation' : safeLocale === 'es' ? 'Automatización' : 'Automação',
      href: `/${safeLocale}/automacao-residencial-local-sem-nuvem`,
    },
    {
      label: safeLocale === 'en' ? 'Security' : safeLocale === 'es' ? 'Seguridad' : 'Segurança',
      href: `/${safeLocale}/seguranca-digital-pratica`,
    },
    {
      label: safeLocale === 'en' ? 'Genealogy' : safeLocale === 'es' ? 'Genealogía' : 'Genealogia',
      href: `/${safeLocale}/genealogia-historia-da-familia`,
    },
    {
      label: safeLocale === 'en' ? 'Home Repair' : safeLocale === 'es' ? 'Reparaciones' : 'Reparos',
      href: `/${safeLocale}/reparo-domestico-manutencao-da-casa`,
    },
    {
      label: safeLocale === 'en' ? 'Stingless Bees' : safeLocale === 'es' ? 'Meliponicultura' : 'Meliponicultura',
      href: `/${safeLocale}/meliponicultura-abelhas-sem-ferrao`,
    },
    { label: copy.tools, href: `/${safeLocale}/ferramentas` },
    { label: copy.contact, href: `/${safeLocale}/${copy.pages.contact}` },
  ]

  return (
    <html lang={htmlLang}>
      <body>
        <div className="top-strip">
          <div className="site-container">
            <span>
              {todayLabel} • {copy.edition}
            </span>
            <div className="top-links">
              <a href={`/${safeLocale}/${copy.pages.about}`}>{copy.about}</a>
              <a href={`/${safeLocale}/${copy.pages.howWeWork}`}>{copy.howWeWork}</a>
              <a href={`/${safeLocale}/${copy.pages.contact}`}>{copy.contact}</a>
              <a href={`/${safeLocale}/newsletter`}>{copy.newsletter}</a>
            </div>
          </div>
        </div>
        <header className="magazine-header">
          <div className="brand-row site-container">
            <a className="magazine-brand" href={`/${safeLocale}`} aria-label="PratiGuide">
              <span className="brand-symbol">P</span>
              <span>
                PRATI<strong>GUIDE</strong>
              </span>
            </a>
            <p className="brand-tagline">{copy.tagline}</p>
            <nav className="locale-switcher" aria-label="Idioma">
              {LOCALES.map((item) => (
                <a
                  className={item === safeLocale ? 'active' : ''}
                  href={`/api/locale?locale=${item}&redirect=${encodeURIComponent(`/${item}`)}`}
                  hrefLang={item}
                  key={item}
                >
                  {item.toUpperCase()}
                </a>
              ))}
            </nav>
          </div>
          <div className="main-navigation">
            <div className="site-container nav-row">
              <nav aria-label="Menu principal">
                {navItems.map((item, index) => (
                  <a className={index === 0 ? 'active' : ''} href={item.href} key={item.href}>
                    {item.label}
                  </a>
                ))}
              </nav>
              <form className="site-search" action={`/${safeLocale}/busca`}>
                <label className="sr-only" htmlFor="site-search">
                  {copy.searchButton}
                </label>
                <input id="site-search" name="q" placeholder={copy.searchPlaceholder} />
                <button type="submit" aria-label={copy.searchButton}>
                  ⌕
                </button>
              </form>
            </div>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="site-container footer-grid">
            <div>
              <a className="magazine-brand footer-brand" href={`/${safeLocale}`}>
                <span className="brand-symbol">P</span>
                <span>
                  PRATI<strong>GUIDE</strong>
                </span>
              </a>
              <p>{copy.footerTagline}</p>
            </div>
            <div>
              <h2>{copy.explore}</h2>
              <a href={`/${safeLocale}/homelab-self-hosting-nas`}>Homelab</a>
              <a href={`/${safeLocale}/automacao-residencial-local-sem-nuvem`}>
                {safeLocale === 'en' ? 'Local Automation' : safeLocale === 'es' ? 'Automatización Local' : 'Automação Local'}
              </a>
              <a href={`/${safeLocale}/ferramentas`}>{copy.tools}</a>
              <a href={`/${safeLocale}/glossario`}>{copy.glossary}</a>
              <a href={`/${safeLocale}/busca`}>{copy.allGuides}</a>
              <a href={`/${safeLocale}/newsletter`}>{copy.newsletter}</a>
            </div>
            <div>
              <h2>{copy.institutional}</h2>
              <a href={`/${safeLocale}/${copy.pages.about}`}>{copy.about}</a>
              <a href={`/${safeLocale}/${copy.pages.howWeWork}`}>{copy.howWeWork}</a>
              <a href={`/${safeLocale}/${copy.pages.editorialPolicy}`}>{copy.editorialPolicy}</a>
              <a href={`/${safeLocale}/${copy.pages.transparency}`}>{copy.transparency}</a>
              <a href={`/${safeLocale}/${copy.pages.contact}`}>{copy.contact}</a>
              <a href={`/${safeLocale}/${copy.pages.privacy}`}>{copy.privacy}</a>
              <a href={`/${safeLocale}/${copy.pages.terms}`}>{copy.terms}</a>
            </div>
          </div>
          <div className="site-container footer-bottom">
            <span>© 2026 PratiGuide</span>
            <span>{copy.footerLanguages}</span>
          </div>
        </footer>
      </body>
    </html>
  )
}
