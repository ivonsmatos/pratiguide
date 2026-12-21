'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculatePaint } from '@/lib/toolsMath'

const COVERAGE_PRESETS = [
  { val: 8, pt: '8 m²/L (textura)', en: '8 m²/L (textured)', es: '8 m²/L (textura)' },
  { val: 10, pt: '10 m²/L (padrão)', en: '10 m²/L (standard)', es: '10 m²/L (estándar)' },
  { val: 12, pt: '12 m²/L (premium)', en: '12 m²/L (premium)', es: '12 m²/L (premium)' },
  { val: 14, pt: '14 m²/L (alto rend.)', en: '14 m²/L (high yield)', es: '14 m²/L (alto rend.)' },
]

export function PaintCalculatorClient({ locale }: { locale: Locale }) {
  const [areaM2, setAreaM2] = useState(48)
  const [openingsM2, setOpeningsM2] = useState(4)
  const [coats, setCoats] = useState(2)
  const [coverage, setCoverage] = useState(10)
  const [wastePct, setWastePct] = useState(10)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () => calculatePaint({ areaM2, openingsM2, coats, coverageM2PerL: coverage, wastePct }),
    [areaM2, openingsM2, coats, coverage, wastePct],
  )

  const comparisons = useMemo(
    () =>
      [1, 2, 3].map((c) => ({
        coats: c,
        result: calculatePaint({ areaM2, openingsM2, coats: c, coverageM2PerL: coverage, wastePct }),
      })),
    [areaM2, openingsM2, coverage, wastePct],
  )

  const canParts: string[] = []
  if (res.canPlan.cans18L > 0) canParts.push(`${res.canPlan.cans18L} × 18 L`)
  if (res.canPlan.cans36L > 0) canParts.push(`${res.canPlan.cans36L} × 3,6 L`)
  if (res.canPlan.cans09L > 0) canParts.push(`${res.canPlan.cans09L} × 0,9 L`)
  const canSummary = canParts.length ? canParts.join(' + ') : '0 L'

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Paint Estimate (${formatDecimal(res.netAreaM2, 1, locale)} m² net × ${coats} coats):`,
        `- Exact paint needed: ${formatDecimal(res.litersExact, 2, locale)} L`,
        `- With ${wastePct}% safety margin: ${formatDecimal(res.litersRecommended, 2, locale)} L`,
        `- Suggested cans: ${canSummary} (${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L total)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de Pintura PratiGuide (${formatDecimal(res.netAreaM2, 1, locale)} m² útiles × ${coats} manos):`,
        `- Pintura exacta: ${formatDecimal(res.litersExact, 2, locale)} L`,
        `- Con ${wastePct}% de margen: ${formatDecimal(res.litersRecommended, 2, locale)} L`,
        `- Latas sugeridas: ${canSummary} (${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L totales)`,
      ].join('\n')
    }
    return [
      `Resumo de Tinta PratiGuide (${formatDecimal(res.netAreaM2, 1, locale)} m² líquidos × ${coats} demãos):`,
      `- Litros exatos: ${formatDecimal(res.litersExact, 2, locale)} L`,
      `- Com ${wastePct}% de margem: ${formatDecimal(res.litersRecommended, 2, locale)} L`,
      `- Compra sugerida: ${canSummary} (${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L no total)`,
    ].join('\n')
  }, [res, coats, wastePct, canSummary, locale])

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
            {locale === 'en' ? 'Wall measurements' : locale === 'es' ? 'Medidas de la pared' : 'Medidas da área'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Multiply perimeter by ceiling height and subtract doors/windows.'
              : locale === 'es'
                ? 'Multiplique el perímetro por la altura y reste puertas y ventanas.'
                : 'Some largura × altura de cada parede e desconte portas e janelas.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="paint-area" className="pg-control-label">
                {locale === 'en' ? 'Total wall area (m²)' : locale === 'es' ? 'Área total (m²)' : 'Área total das paredes (m²)'}
              </label>
              <span className="pg-control-readout">{areaM2} m²</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={5}
                max={300}
                step={1}
                value={areaM2}
                onChange={(e) => setAreaM2(Number(e.target.value))}
                className="pg-slider"
                aria-label="m2"
              />
              <input
                id="paint-area"
                type="number"
                min={1}
                max={2000}
                value={areaM2}
                onChange={(e) => setAreaM2(Math.max(1, Number(e.target.value) || 1))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="paint-openings" className="pg-control-label">
                {locale === 'en' ? 'Doors & windows (m²)' : locale === 'es' ? 'Puertas y ventanas (m²)' : 'Desconto portas/janelas (m²)'}
              </label>
              <span className="pg-control-readout">{openingsM2} m²</span>
            </div>
            <div className="pg-stepper-row">
              <input
                id="paint-openings"
                type="number"
                min={0}
                max={areaM2}
                step={0.5}
                value={openingsM2}
                onChange={(e) => setOpeningsM2(Math.max(0, Number(e.target.value) || 0))}
                className="pg-num-input"
              />
              <span style={{ fontSize: '0.82rem', color: 'var(--pg-tool-muted)' }}>
                {locale === 'en' ? '1 standard door ≈ 1.7 m²' : locale === 'es' ? '1 puerta ≈ 1,7 m²' : '1 porta padrão ≈ 1,7 m²'}
              </span>
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Coats' : locale === 'es' ? 'Manos' : 'Demãos'}
              </span>
              <span className="pg-control-readout">{coats}×</span>
            </div>
            <div className="pg-pill-grid">
              {[1, 2, 3, 4].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCoats(c)}
                  className={coats === c ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {c} {locale === 'en' ? (c === 1 ? 'coat' : 'coats') : locale === 'es' ? (c === 1 ? 'mano' : 'manos') : c === 1 ? 'demão' : 'demãos'}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Paint yield (per coat)' : locale === 'es' ? 'Rendimiento por mano' : 'Rendimento da tinta'}
              </span>
              <span className="pg-control-readout">{coverage} m²/L</span>
            </div>
            <div className="pg-pill-grid">
              {COVERAGE_PRESETS.map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setCoverage(p.val)}
                  className={coverage === p.val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Safety margin' : locale === 'es' ? 'Margen de pérdida' : 'Margem de sobra'}
              </span>
              <span className="pg-control-readout">{wastePct}%</span>
            </div>
            <div className="pg-pill-grid">
              {[0, 10, 15, 20].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWastePct(w)}
                  className={wastePct === w ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  +{w}%
                </button>
              ))}
            </div>
          </div>

          <div className="pg-inset-summary">
            <div className="pg-inset-summary-label">
              <strong>{locale === 'en' ? 'Net painted area' : locale === 'es' ? 'Área pintada total' : 'Área líquida × demãos'}</strong>
              <span>{formatDecimal(res.netAreaM2, 1, locale)} m² × {coats}</span>
            </div>
            <span className="pg-inset-summary-value">{formatDecimal(res.totalPaintedAreaM2, 1, locale)} m²</span>
          </div>
        </section>

        <section aria-live="polite">
          <div className="pg-results-header">
            <h2>
              {locale === 'en' ? 'Paint & cans needed' : locale === 'es' ? 'Pintura y latas necesarias' : 'Resultado e latas sugeridas'}
            </h2>
          </div>

          <div className="pg-tool-card" style={{ marginBottom: 16, border: '2px solid var(--pg-tool-teal)' }}>
            <div className="pg-option-head">
              <div>
                <span className="pg-option-name">
                  {locale === 'en' ? 'Recommended purchase' : locale === 'es' ? 'Compra recomendada' : 'Compra recomendada'}
                </span>
                <span className="pg-option-tagline">{canSummary}</span>
              </div>
              <span className="pg-badge pg-badge-selected">{coats}×</span>
            </div>
            <div className="pg-metric-main">
              <span className="pg-metric-big">{formatDecimal(res.litersRecommended, 2, locale)}</span>
              <span className="pg-metric-unit">L</span>
            </div>
            <p className="pg-metric-sub">
              {locale === 'en'
                ? `Exact: ${formatDecimal(res.litersExact, 2, locale)} L | Total bought: ${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L`
                : locale === 'es'
                  ? `Exacto: ${formatDecimal(res.litersExact, 2, locale)} L | Comprado: ${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L`
                  : `Exato: ${formatDecimal(res.litersExact, 2, locale)} L | Total nas latas: ${formatDecimal(res.canPlan.totalBoughtL, 2, locale)} L`}
            </p>
            <div className="pg-seg-bar" aria-hidden="true">
              <div
                className="pg-seg-usable"
                style={{
                  width: `${res.canPlan.totalBoughtL > 0 ? Math.min(100, (res.litersExact / res.canPlan.totalBoughtL) * 100) : 0}%`,
                }}
              />
              <div
                className="pg-seg-protection"
                style={{
                  width: `${res.canPlan.totalBoughtL > 0 ? Math.max(0, 100 - (res.litersExact / res.canPlan.totalBoughtL) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="pg-cards-grid">
            {comparisons.map(({ coats: c, result: r }) => {
              const isSel = c === coats
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCoats(c)}
                  className={isSel ? 'pg-option-card is-selected' : 'pg-option-card'}
                >
                  <div className="pg-option-head">
                    <span className="pg-option-name">
                      {c} {locale === 'en' ? (c === 1 ? 'coat' : 'coats') : locale === 'es' ? (c === 1 ? 'mano' : 'manos') : c === 1 ? 'demão' : 'demãos'}
                    </span>
                    {isSel ? (
                      <span className="pg-badge pg-badge-selected">
                        {locale === 'en' ? 'Selected' : locale === 'es' ? 'Seleccionado' : 'Selecionado'}
                      </span>
                    ) : null}
                  </div>
                  <div className="pg-metric-main">
                    <span className="pg-metric-big">{formatDecimal(r.litersRecommended, 2, locale)}</span>
                    <span className="pg-metric-unit">L</span>
                  </div>
                  <p className="pg-card-formula">
                    {r.canPlan.cans18L > 0 ? `${r.canPlan.cans18L}×18L ` : ''}
                    {r.canPlan.cans36L > 0 ? `${r.canPlan.cans36L}×3,6L ` : ''}
                    {r.canPlan.cans09L > 0 ? `${r.canPlan.cans09L}×0,9L` : ''}
                  </p>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Shopping summary to copy' : locale === 'es' ? 'Resumen de compra' : 'Resumo para levar à loja de tintas'}
        </h2>
        <textarea readOnly value={summaryText} className="pg-summary-textarea" />
        <button type="button" onClick={handleCopy} className="pg-btn-teal">
          {copied
            ? locale === 'en'
              ? 'Summary copied'
              : locale === 'es'
                ? 'Resumen copiado'
                : 'Resumo copiado'
            : locale === 'en'
              ? 'Copy summary'
              : locale === 'es'
                ? 'Copiar resumen'
                : 'Copiar resumo'}
        </button>
      </section>
    </div>
  )
}
