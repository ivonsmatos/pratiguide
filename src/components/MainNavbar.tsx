'use client'

import { useState } from 'react'

type MenuItem = { label: string; href: string }

type Props = {
  locale: string
  homeLabel: string
  categoriesLabel: string
  toolsLabel: string
  pagesLabel: string
  glossaryLabel: string
  allGuidesLabel: string
  searchPlaceholder: string
  searchButtonLabel: string
  aboutHref: string
  categoriesMenu: MenuItem[]
  toolsMenu: MenuItem[]
  pagesMenu: MenuItem[]
}

export function MainNavbar({
  locale,
  homeLabel,
  categoriesLabel,
  toolsLabel,
  pagesLabel,
  glossaryLabel,
  allGuidesLabel,
  searchPlaceholder,
  searchButtonLabel,
  aboutHref,
  categoriesMenu,
  toolsMenu,
  pagesMenu,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="nxp-navbar">
      <div className="site-container nxp-navbar-inner">
        <button
          type="button"
          className="nxp-mobile-toggle"
          aria-expanded={mobileOpen}
          aria-label="Abrir menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`nxp-nav${mobileOpen ? ' is-open' : ''}`} aria-label="Menu principal">
          <ul className="nxp-nav-list">
            <li className="nxp-nav-item">
              <a className="nxp-nav-link" href={`/${locale}`}>
                {homeLabel}
              </a>
            </li>
            <li className="nxp-nav-item has-dropdown">
              <a className="nxp-nav-link" href={`/${locale}/busca`}>
                {categoriesLabel}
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
              <a className="nxp-nav-link" href={`/${locale}/ferramentas`}>
                {toolsLabel}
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
              <a className="nxp-nav-link" href={aboutHref}>
                {pagesLabel}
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
              <a className="nxp-nav-link" href={`/${locale}/glossario`}>
                {glossaryLabel}
              </a>
            </li>
            <li className="nxp-nav-item">
              <a className="nxp-nav-link" href={`/${locale}/busca`}>
                {allGuidesLabel}
              </a>
            </li>
          </ul>
        </nav>

        <form className="nxp-menu-search" action={`/${locale}/busca`}>
          <label className="sr-only" htmlFor="site-search">
            {searchButtonLabel}
          </label>
          <input id="site-search" name="q" placeholder={searchPlaceholder} />
          <button type="submit" aria-label={searchButtonLabel}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  )
}
