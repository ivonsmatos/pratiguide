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
  const todayLabel = formatDateByLocale(new Date(), safeLocale, false)

  const categoriesMenu = [
    { label: 'Homelab / Self-hosting / NAS', href: `/${safeLocale}/homelab-self-hosting-nas` },
    {
      label:
        safeLocale === 'en'
          ? 'Local Smart Home'
          : safeLocale === 'es'
            ? 'Automatización Local'
            : 'Automação Residencial Local',
      href: `/${safeLocale}/automacao-residencial-local-sem-nuvem`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Practical Digital Security'
          : safeLocale === 'es'
            ? 'Seguridad Digital Práctica'
            : 'Segurança Digital Prática',
      href: `/${safeLocale}/seguranca-digital-pratica`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Genealogy & Family History'
          : safeLocale === 'es'
            ? 'Genealogía e Historia Familiar'
            : 'Genealogia / História da Família',
      href: `/${safeLocale}/genealogia-historia-da-familia`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Home Repair & Maintenance'
          : safeLocale === 'es'
            ? 'Reparación y Mantenimiento'
            : 'Reparo Doméstico / Manutenção',
      href: `/${safeLocale}/reparo-domestico-manutencao-da-casa`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Stingless Beekeeping'
          : safeLocale === 'es'
            ? 'Meliponicultura'
            : 'Meliponicultura / Abelhas sem Ferrão',
      href: `/${safeLocale}/meliponicultura-abelhas-sem-ferrao`,
    },
  ]

  const toolsMenu = [
    {
      label:
        safeLocale === 'en'
          ? 'NAS & RAID Calculator'
          : safeLocale === 'es'
            ? 'Calculadora NAS y RAID'
            : 'Calculadora de NAS e RAID',
      href: `/${safeLocale}/ferramentas/calculadora-nas-raid`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Zigbee Comparator'
          : safeLocale === 'es'
            ? 'Comparador Zigbee'
            : 'Comparador Zigbee',
      href: `/${safeLocale}/ferramentas/comparador-zigbee`,
    },
    {
      label:
        safeLocale === 'en'
          ? 'Security Checklist Generator'
          : safeLocale === 'es'
            ? 'Generador de Checklist de Seguridad'
            : 'Gerador de Checklist de Segurança',
      href: `/${safeLocale}/ferramentas/checklist-seguranca-homelab`,
    },
    { label: copy.tools, href: `/${safeLocale}/ferramentas` },
  ]

  const pagesMenu = [
    { label: copy.about, href: `/${safeLocale}/${copy.pages.about}` },
    { label: copy.howWeWork, href: `/${safeLocale}/${copy.pages.howWeWork}` },
    { label: copy.editorialPolicy, href: `/${safeLocale}/${copy.pages.editorialPolicy}` },
    { label: copy.transparency, href: `/${safeLocale}/${copy.pages.transparency}` },
    { label: copy.contact, href: `/${safeLocale}/${copy.pages.contact}` },
    { label: copy.newsletter, href: `/${safeLocale}/newsletter` },
  ]

  const bannerKicker =
    safeLocale === 'en'
      ? 'FREE INTERACTIVE TOOLS'
      : safeLocale === 'es'
        ? 'HERRAMIENTAS GRATUITAS'
        : 'FERRAMENTAS INTERATIVAS GRATUITAS'
  const bannerTitle =
    safeLocale === 'en'
      ? 'NAS/RAID Calculator, Zigbee Comparator & Security Checklist'
      : safeLocale === 'es'
        ? 'Calculadora NAS/RAID, Comparador Zigbee y Checklist de Seguridad'
        : 'Calculadora NAS/RAID, Comparador Zigbee e Checklist de Segurança'
  const bannerCta =
    safeLocale === 'en' ? 'Open tools' : safeLocale === 'es' ? 'Abrir herramientas' : 'Abrir ferramentas'

  const footerTags = [
    { label: 'Homelab', href: `/${safeLocale}/homelab-self-hosting-nas` },
    { label: 'Zigbee', href: `/${safeLocale}/automacao-residencial-local-sem-nuvem` },
    { label: '2FA & Senhas', href: `/${safeLocale}/seguranca-digital-pratica` },
    { label: 'Genealogia', href: `/${safeLocale}/genealogia-historia-da-familia` },
    { label: 'Reparos', href: `/${safeLocale}/reparo-domestico-manutencao-da-casa` },
    { label: 'Meliponicultura', href: `/${safeLocale}/meliponicultura-abelhas-sem-ferrao` },
    { label: copy.glossary, href: `/${safeLocale}/glossario` },
    { label: copy.tools, href: `/${safeLocale}/ferramentas` },
  ]

  return (
    <html lang={htmlLang}>
      <body>
        {/* Tier 1: Dark Navy Topbar (#1c3459) matching NextPage */}
        <div className="nxp-topbar">
          <div className="site-container nxp-topbar-inner">
            <nav className="nxp-topbar-links" aria-label="Links institucionais">
              <a href={`/${safeLocale}/${copy.pages.about}`}>{copy.about}</a>
              <a href={`/${safeLocale}/homelab-self-hosting-nas`}>Homelab</a>
              <a href={`/${safeLocale}/automacao-residencial-local-sem-nuvem`}>
                {safeLocale === 'en' ? 'Smart Home' : safeLocale === 'es' ? 'Automatización' : 'Automação'}
              </a>
              <a href={`/${safeLocale}/ferramentas`}>{copy.tools}</a>
              <a href={`/${safeLocale}/glossario`}>{copy.glossary}</a>
            </nav>
            <div className="nxp-topbar-right">
              <span className="nxp-topbar-date">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{todayLabel}</span>
              </span>
              <nav className="nxp-locale-bar" aria-label="Idioma">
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
          </div>
        </div>

        {/* Tier 2 + Tier 3: White Logo/Banner Row + Bright Blue Main Navbar */}
        <header className="nxp-header">
          <div className="nxp-adbar">
            <div className="site-container nxp-adbar-inner">
              <a className="nxp-brand" href={`/${safeLocale}`} aria-label="PratiGuide">
                <span className="nxp-brand-mark">P</span>
                <span className="nxp-brand-word">
                  <strong>PRATI</strong>GUIDE
                </span>
              </a>
              <a className="nxp-header-banner" href={`/${safeLocale}/ferramentas`}>
                <div>
                  <span className="nxp-banner-kicker">{bannerKicker}</span>
                  <strong>{bannerTitle}</strong>
                </div>
                <span className="nxp-banner-cta">{bannerCta} →</span>
              </a>
            </div>
          </div>

          {/* Tier 3: Bright Blue Full-Width Main Navbar (#097bed) */}
          <div className="nxp-navbar">
            <div className="site-container nxp-navbar-inner">
              <nav className="nxp-nav" aria-label="Menu principal">
                <ul className="nxp-nav-list">
                  <li className="nxp-nav-item">
                    <a className="nxp-nav-link" href={`/${safeLocale}`}>
                      {copy.home}
                    </a>
                  </li>
                  <li className="nxp-nav-item has-dropdown">
                    <a className="nxp-nav-link" href={`/${safeLocale}/busca`}>
                      {copy.categories}
                    </a>
                    <ul className="nxp-dropdown">
                      {categoriesMenu.map((item) => (
                        <li key={item.href}>
                          <a href={item.href}>{item.label}</a>
                        </li>
                      ))}
                    </ul>
                  </li>
                  <li className="nxp-nav-item has-dropdown">
                    <a className="nxp-nav-link" href={`/${safeLocale}/ferramentas`}>
                      {copy.tools}
                    </a>
                    <ul className="nxp-dropdown">
                      {toolsMenu.map((item) => (
                        <li key={item.href}>
                          <a href={item.href}>{item.label}</a>
                        </li>
                      ))}
                    </ul>
                  </li>
                  <li className="nxp-nav-item has-dropdown">
                    <a className="nxp-nav-link" href={`/${safeLocale}/${copy.pages.about}`}>
                      {safeLocale === 'en' ? 'Pages' : safeLocale === 'es' ? 'Páginas' : 'Páginas'}
                    </a>
                    <ul className="nxp-dropdown">
                      {pagesMenu.map((item) => (
                        <li key={item.href}>
                          <a href={item.href}>{item.label}</a>
                        </li>
                      ))}
                    </ul>
                  </li>
                  <li className="nxp-nav-item">
                    <a className="nxp-nav-link" href={`/${safeLocale}/glossario`}>
                      {copy.glossary}
                    </a>
                  </li>
                  <li className="nxp-nav-item">
                    <a className="nxp-nav-link" href={`/${safeLocale}/busca`}>
                      {copy.allGuides}
                    </a>
                  </li>
                </ul>
              </nav>

              <form className="nxp-menu-search" action={`/${safeLocale}/busca`}>
                <label className="sr-only" htmlFor="site-search">
                  {copy.searchButton}
                </label>
                <input id="site-search" name="q" placeholder={copy.searchPlaceholder} />
                <button type="submit" aria-label={copy.searchButton}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </header>

        {children}

        {/* Rich 4-Column Dark Navy Footer (#102950) matching NextPage */}
        <footer className="nxp-footer">
          <div className="site-container nxp-footer-grid">
            <div className="nxp-footer-col">
              <a className="nxp-brand nxp-brand-inverse" href={`/${safeLocale}`}>
                <span className="nxp-brand-mark">P</span>
                <span className="nxp-brand-word">
                  <strong>PRATI</strong>GUIDE
                </span>
              </a>
              <p>{copy.footerTagline}</p>
              <div className="nxp-footer-locales">
                {LOCALES.map((item) => (
                  <a
                    className={item === safeLocale ? 'active' : ''}
                    href={`/api/locale?locale=${item}&redirect=${encodeURIComponent(`/${item}`)}`}
                    key={`footer-loc-${item}`}
                  >
                    {item.toUpperCase()}
                  </a>
                ))}
              </div>
            </div>

            <div className="nxp-footer-col">
              <h2>{safeLocale === 'en' ? 'Topics & Tags' : safeLocale === 'es' ? 'Temas y Etiquetas' : 'Temas e Tags'}</h2>
              <div className="nxp-footer-tags">
                {footerTags.map((tag) => (
                  <a href={tag.href} key={tag.href}>
                    {tag.label}
                  </a>
                ))}
              </div>
            </div>

            <div className="nxp-footer-col">
              <h2>{copy.institutional}</h2>
              <ul className="nxp-footer-links">
                <li>
                  <a href={`/${safeLocale}/${copy.pages.about}`}>{copy.about}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.howWeWork}`}>{copy.howWeWork}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.editorialPolicy}`}>{copy.editorialPolicy}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.transparency}`}>{copy.transparency}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.contact}`}>{copy.contact}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.privacy}`}>{copy.privacy}</a>
                </li>
                <li>
                  <a href={`/${safeLocale}/${copy.pages.terms}`}>{copy.terms}</a>
                </li>
              </ul>
            </div>

            <div className="nxp-footer-col">
              <h2>{copy.popular}</h2>
              <ul className="nxp-footer-mini-posts">
                <li>
                  <a href={`/${safeLocale}/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem`}>
                    <img src="/images/covers/homelab-server.jpg" alt="Homelab do zero" width={72} height={54} />
                    <span>O que é homelab e como começar do zero</span>
                  </a>
                </li>
                <li>
                  <a href={`/${safeLocale}/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet`}>
                    <img src="/images/covers/smarthome-zigbee-sensors.jpg" alt="Automação sem nuvem" width={72} height={54} />
                    <span>Automação sem nuvem: casa local sem internet</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="nxp-footer-bottom">
            <div className="site-container nxp-footer-bottom-inner">
              <div className="nxp-footer-pipe-links">
                <a href={`/${safeLocale}/${copy.pages.about}`}>{copy.about}</a>
                <a href={`/${safeLocale}/busca`}>{copy.allGuides}</a>
                <a href={`/${safeLocale}/ferramentas`}>{copy.tools}</a>
                <a href={`/${safeLocale}/glossario`}>{copy.glossary}</a>
                <a href={`/${safeLocale}/newsletter`}>{copy.newsletter}</a>
              </div>
              <span>© 2026 PratiGuide • {copy.footerLanguages}</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
