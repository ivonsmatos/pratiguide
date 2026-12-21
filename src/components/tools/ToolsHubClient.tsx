'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'

export type HubToolCard = {
  id: string
  badge: string
  name: string
  summary: string
  href: string
}

export type CategoryKey =
  | 'all'
  | 'homelab'
  | 'automation'
  | 'security'
  | 'repair'
  | 'bees'
  | 'genealogy'
  | 'finance'

export function isCategoryKey(value: string | undefined): value is CategoryKey {
  return (
    value === 'all' ||
    value === 'homelab' ||
    value === 'automation' ||
    value === 'security' ||
    value === 'repair' ||
    value === 'bees' ||
    value === 'genealogy' ||
    value === 'finance'
  )
}

const GROUP_BY_ID: Record<string, Exclude<CategoryKey, 'all'>> = {
  'nas-raid': 'homelab',
  'homelab-power': 'homelab',
  'backup-321': 'homelab',
  'ups-sizing': 'homelab',
  zigbee: 'automation',
  'zigbee-mesh': 'automation',
  security: 'security',
  'breach-24h': 'security',
  'scam-simulator': 'security',
  passphrase: 'security',
  paint: 'repair',
  flooring: 'repair',
  'home-maintenance': 'repair',
  'ac-btu': 'repair',
  'bee-hive': 'bees',
  'bee-calendar': 'bees',
  genealogy: 'genealogy',
  'surname-variants': 'genealogy',
  'hourly-rate': 'finance',
  'compound-interest': 'finance',
  'fuel-trip': 'finance',
  'loan-sac-price': 'finance',
  'percentage-rule3': 'finance',
  'bbq-party': 'finance',
}

const CATEGORIES: Array<{ key: CategoryKey; label: Record<Locale, string> }> = [
  { key: 'all', label: { pt: 'Todas', en: 'All', es: 'Todas' } },
  { key: 'homelab', label: { pt: 'Homelab & NAS', en: 'Homelab & NAS', es: 'Homelab & NAS' } },
  { key: 'automation', label: { pt: 'Automação Local', en: 'Smart Home', es: 'Automatización' } },
  { key: 'security', label: { pt: 'Segurança Digital', en: 'Security', es: 'Seguridad' } },
  { key: 'repair', label: { pt: 'Casa & Reparos', en: 'Home Repair', es: 'Hogar y Reparación' } },
  { key: 'bees', label: { pt: 'Meliponicultura', en: 'Stingless Bees', es: 'Meliponicultura' } },
  { key: 'genealogy', label: { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' } },
  { key: 'finance', label: { pt: 'Finanças & Dia a Dia', en: 'Finance & Daily', es: 'Finanzas y Diario' } },
]

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function ToolsHubClient({
  tools,
  locale,
  initialCategory = 'all',
}: {
  tools: HubToolCard[]
  locale: Locale
  initialCategory?: CategoryKey
}) {
  const [selected, setSelected] = useState<CategoryKey>(initialCategory)
  const [query, setQuery] = useState('')

  const handleSelectCategory = (key: CategoryKey) => {
    setSelected(key)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (key === 'all') url.searchParams.delete('cat')
      else url.searchParams.set('cat', key)
      window.history.replaceState({}, '', url.pathname + url.search)
    }
  }

  const openLabel =
    locale === 'en' ? 'Open tool' : locale === 'es' ? 'Abrir herramienta' : 'Abrir ferramenta'

  const counts = useMemo(() => {
    const map: Record<CategoryKey, number> = {
      all: tools.length,
      homelab: 0,
      automation: 0,
      security: 0,
      repair: 0,
      bees: 0,
      genealogy: 0,
      finance: 0,
    }
    for (const t of tools) {
      const grp = GROUP_BY_ID[t.id] ?? 'finance'
      map[grp]++
    }
    return map
  }, [tools])

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim())
    return tools.filter((t) => {
      const grp = GROUP_BY_ID[t.id] ?? 'finance'
      if (selected !== 'all' && grp !== selected) return false
      if (!q) return true
      const hay = normalizeText(`${t.name} ${t.summary} ${t.badge}`)
      return hay.includes(q)
    })
  }, [tools, selected, query])

  return (
    <div>
      <section className="pg-tool-card" style={{ marginBottom: 22, padding: 18 }}>
        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'en'
                ? 'Search tools (e.g. RAID, paint, BTU, hourly rate, BBQ)...'
                : locale === 'es'
                  ? 'Buscar herramientas (ej.: RAID, pintura, BTU, asado)...'
                  : 'Buscar ferramenta (ex.: RAID, tinta, BTUs, CLT, churrasco, juros)...'
            }
            aria-label={
              locale === 'en' ? 'Search tools' : locale === 'es' ? 'Buscar herramientas' : 'Buscar ferramentas'
            }
            className="pg-num-input"
            style={{ flex: '1 1 280px', textAlign: 'left', maxWidth: 460 }}
          />
          <span style={{ fontSize: '0.88rem', color: 'var(--pg-tool-muted)', fontWeight: 600 }}>
            {locale === 'en'
              ? `Showing ${filtered.length} of ${tools.length} tools`
              : locale === 'es'
                ? `Mostrando ${filtered.length} de ${tools.length} herramientas`
                : `Exibindo ${filtered.length} de ${tools.length} ferramentas`}
          </span>
        </div>

        <div className="pg-pill-grid" role="tablist" aria-label="Categorias de ferramentas">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={selected === cat.key}
              onClick={() => handleSelectCategory(cat.key)}
              className={selected === cat.key ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
            >
              {cat.label[locale]} ({counts[cat.key]})
            </button>
          ))}
        </div>
      </section>

      {filtered.length > 0 ? (
        <div className="pg-hub-grid">
          {filtered.map((tool) => (
            <article className="pg-hub-card" key={tool.id}>
              <div>
                <span className="pg-badge pg-badge-teal-soft">{tool.badge}</span>
                <h2>{tool.name}</h2>
                <p>{tool.summary}</p>
              </div>
              <a className="pg-btn-teal" href={tool.href}>
                {openLabel} →
              </a>
            </article>
          ))}
        </div>
      ) : (
        <section className="pg-tool-card" style={{ textAlign: 'center', padding: 28 }}>
          <p style={{ margin: '0 0 12px', color: 'var(--pg-tool-muted)' }}>
            {locale === 'en'
              ? 'No tools matched your filter.'
              : locale === 'es'
                ? 'Ninguna herramienta coincide con su búsqueda.'
                : 'Nenhuma ferramenta encontrada com esse filtro.'}
          </p>
          <button
            type="button"
            onClick={() => {
              handleSelectCategory('all')
              setQuery('')
            }}
            className="pg-btn-teal"
          >
            {locale === 'en' ? 'Show all tools' : locale === 'es' ? 'Ver todas' : 'Mostrar todas as ferramentas'}
          </button>
        </section>
      )}
    </div>
  )
}
