'use client'

import { useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import {
  BEE_SPECIES_LIST,
  type BeeRegion,
  type BeeSpeciesId,
  buildBeeCalendar,
} from '@/lib/toolsMath'

const REGIONS: Array<{ id: BeeRegion; label: Record<Locale, string> }> = [
  { id: 'sul', label: { pt: 'Sul (inverno frio)', en: 'South (cold winter)', es: 'Sur (invierno frío)' } },
  { id: 'sudeste_centro', label: { pt: 'Sudeste / Centro-Oeste', en: 'Southeast / Center-West', es: 'Sudeste / Centro' } },
  { id: 'nordeste', label: { pt: 'Nordeste (seca / chuvas)', en: 'Northeast (dry / rainy)', es: 'Nordeste (seco / lluvias)' } },
  { id: 'norte', label: { pt: 'Norte / Amazônica', en: 'North / Tropical wet', es: 'Norte / Tropical húmedo' } },
]

export function BeeCalendarClient({ locale }: { locale: Locale }) {
  const [speciesId, setSpeciesId] = useState<BeeSpeciesId>('jatai')
  const [region, setRegion] = useState<BeeRegion>('sudeste_centro')
  const [copied, setCopied] = useState(false)

  const cal = useMemo(() => buildBeeCalendar(speciesId, region), [speciesId, region])

  const summaryText = useMemo(() => {
    const header =
      locale === 'en'
        ? `PratiGuide Meliponary Calendar (${cal.spec.name[locale]} | ${REGIONS.find((r) => r.id === region)?.label[locale]}):`
        : locale === 'es'
          ? `Calendario de Meliponario PratiGuide (${cal.spec.name[locale]} | ${REGIONS.find((r) => r.id === region)?.label[locale]}):`
          : `Calendário do Meliponário PratiGuide (${cal.spec.name[locale]} | ${REGIONS.find((r) => r.id === region)?.label[locale]}):`
    const lines = [header]
    for (const s of cal.seasons) {
      lines.push('', `[${s.months[locale]} - ${s.focus[locale]}]`)
      for (const t of s.tasks[locale]) lines.push(`- ${t}`)
    }
    return lines.join('\n')
  }, [cal, region, locale])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      <div className="pg-tool-workspace">
        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Species & region' : locale === 'es' ? 'Especie y región' : 'Espécie e região do meliponário'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Select your native stingless bee species and local climate to generate an annual seasonal care calendar.'
              : locale === 'es'
                ? 'Seleccione su especie nativa y región para generar la agenda estacional de manejo.'
                : 'Escolha a espécie nativa e sua região para gerar a agenda anual de divisões, revisão, proteção térmica e colheita.'}
          </p>

          <div className="pg-control-block">
            <span className="pg-control-label" style={{ display: 'block', marginBottom: 8 }}>
              {locale === 'en' ? 'Stingless bee species' : locale === 'es' ? 'Especie' : 'Espécie'}
            </span>
            <div className="pg-pill-grid">
              {BEE_SPECIES_LIST.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSpeciesId(sp.id)}
                  className={speciesId === sp.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {sp.name[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <span className="pg-control-label" style={{ display: 'block', marginBottom: 8 }}>
              {locale === 'en' ? 'Region / climate pattern' : locale === 'es' ? 'Región / clima' : 'Região / regime climático'}
            </span>
            <div className="pg-pill-grid">
              {REGIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegion(r.id)}
                  className={region === r.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {r.label[locale]}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {cal.spec.name[locale]} ({cal.spec.scientific})
          </h2>
          <p className="pg-tool-card-sub">
            {cal.spec.temperament[locale]} | {cal.spec.regions[locale]}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Best split window' : locale === 'es' ? 'Mejor época de división' : 'Melhor janela de divisão'}
              </span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {cal.bestDivisionWindow[locale]}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Avoid opening hives' : locale === 'es' ? 'Evitar abrir cajas' : 'Evite abrir as caixas'}
              </span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {cal.avoidOpeningWindow[locale]}
              </span>
            </div>
          </div>

          <div className="pg-actions-row">
            <button type="button" onClick={handleCopy} className="pg-btn-teal">
              {copied
                ? locale === 'en'
                  ? 'Calendar copied'
                  : locale === 'es'
                    ? 'Calendario copiado'
                    : 'Calendário copiado'
                : locale === 'en'
                  ? 'Copy calendar'
                  : locale === 'es'
                    ? 'Copiar calendario'
                    : 'Copiar calendário'}
            </button>
            <button type="button" onClick={() => window.print()} className="pg-btn-ghost">
              {locale === 'en' ? 'Print / Save PDF' : locale === 'es' ? 'Imprimir / PDF' : 'Imprimir / Salvar PDF'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Seasonal management plan' : locale === 'es' ? 'Agenda estacional de manejo' : 'Agenda sazonal de manejo'}
        </h2>
        <div style={{ display: 'grid', gap: 14 }}>
          {cal.seasons.map((s) => (
            <article
              key={s.id}
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid var(--pg-tool-border, #e2e8f0)',
              }}
            >
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="pg-badge pg-badge-teal-soft">{s.months[locale]}</span>
                <strong>{s.focus[locale]}</strong>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.92rem', color: 'var(--pg-tool-muted)' }}>
                {s.tasks[locale].map((t, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {t}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
