'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import {
  calculateFlooring,
  type FlooringLayoutPattern,
} from '@/lib/toolsMath'

const TILE_PRESETS = [
  { w: 45, l: 45, box: 2.02, label: '45 × 45 cm' },
  { w: 60, l: 60, box: 1.44, label: '60 × 60 cm' },
  { w: 80, l: 80, box: 1.92, label: '80 × 80 cm' },
  { w: 20, l: 120, box: 1.44, label: '20 × 120 cm' },
]

export function FlooringCalculatorClient({ locale }: { locale: Locale }) {
  const [areaM2, setAreaM2] = useState(32)
  const [tileW, setTileW] = useState(60)
  const [tileL, setTileL] = useState(60)
  const [boxM2, setBoxM2] = useState(1.44)
  const [pattern, setPattern] = useState<FlooringLayoutPattern>('straight')
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateFlooring({
        areaM2,
        tileWidthCm: tileW,
        tileLengthCm: tileL,
        boxCoverageM2: boxM2,
        layoutPattern: pattern,
      }),
    [areaM2, tileW, tileL, boxM2, pattern],
  )

  const comparisons = useMemo(
    () =>
      (['straight', 'diagonal', 'herringbone'] as FlooringLayoutPattern[]).map((p) => ({
        pattern: p,
        result: calculateFlooring({
          areaM2,
          tileWidthCm: tileW,
          tileLengthCm: tileL,
          boxCoverageM2: boxM2,
          layoutPattern: p,
        }),
      })),
    [areaM2, tileW, tileL, boxM2],
  )

  const patternLabel = (p: FlooringLayoutPattern) => {
    if (p === 'diagonal') return locale === 'en' ? 'Diagonal (+15%)' : locale === 'es' ? 'Diagonal (+15%)' : 'Diagonal (+15%)'
    if (p === 'herringbone') return locale === 'en' ? 'Herringbone (+20%)' : locale === 'es' ? 'Espiga (+20%)' : 'Espinha de peixe (+20%)'
    return locale === 'en' ? 'Straight (+10%)' : locale === 'es' ? 'Recto (+10%)' : 'Reto / alinhado (+10%)'
  }

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Flooring Estimate (${formatDecimal(res.netAreaM2, 1, locale)} m² + ${res.wastePct}% cuts):`,
        `- Total area to cover: ${formatDecimal(res.totalAreaWithWasteM2, 2, locale)} m² (${res.tilesNeeded} tiles of ${tileW}×${tileL} cm)`,
        `- Boxes to buy: ${res.boxesNeeded} boxes (${formatDecimal(res.totalBoughtM2, 2, locale)} m² total)`,
        `- Adhesive mortar: ${res.mortarBags20kg} bags (20 kg) | Grout: ~${formatDecimal(res.groutKg, 1, locale)} kg`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de Pisos PratiGuide (${formatDecimal(res.netAreaM2, 1, locale)} m² + ${res.wastePct}% cortes):`,
        `- Área total con pérdida: ${formatDecimal(res.totalAreaWithWasteM2, 2, locale)} m² (${res.tilesNeeded} piezas de ${tileW}×${tileL} cm)`,
        `- Cajas a comprar: ${res.boxesNeeded} cajas (${formatDecimal(res.totalBoughtM2, 2, locale)} m² totales)`,
        `- Pegamento: ${res.mortarBags20kg} sacos (20 kg) | Fragua/pastina: ~${formatDecimal(res.groutKg, 1, locale)} kg`,
      ].join('\n')
    }
    return [
      `Lista de Piso e Revestimento PratiGuide (${formatDecimal(res.netAreaM2, 1, locale)} m² + ${res.wastePct}% cortes):`,
      `- Área com perda: ${formatDecimal(res.totalAreaWithWasteM2, 2, locale)} m² (${res.tilesNeeded} peças de ${tileW}×${tileL} cm)`,
      `- Caixas para comprar: ${res.boxesNeeded} caixas (${formatDecimal(res.totalBoughtM2, 2, locale)} m² no total)`,
      `- Argamassa colante: ${res.mortarBags20kg} sacos de 20 kg | Rejunte: ~${formatDecimal(res.groutKg, 1, locale)} kg`,
    ].join('\n')
  }, [res, tileW, tileL, locale])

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
            {locale === 'en' ? 'Room & tile specs' : locale === 'es' ? 'Ambiente y cerámica' : 'Medidas do ambiente e da peça'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Check the exact m² per box printed on the manufacturer label before buying.'
              : locale === 'es'
                ? 'Verifique los m² por caja impresos en la etiqueta del fabricante.'
                : 'Confira na etiqueta da caixa do fabricante quantos m² vêm em cada caixa.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="fl-area" className="pg-control-label">
                {locale === 'en' ? 'Floor / wall area (m²)' : locale === 'es' ? 'Área total (m²)' : 'Área do ambiente (m²)'}
              </label>
              <span className="pg-control-readout">{areaM2} m²</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={4}
                max={200}
                step={1}
                value={Math.min(200, areaM2)}
                onChange={(e) => setAreaM2(Number(e.target.value))}
                className="pg-slider"
                aria-label="m2"
              />
              <input
                id="fl-area"
                type="number"
                min={1}
                max={10000}
                value={areaM2}
                onChange={(e) => setAreaM2(Math.max(1, Number(e.target.value) || 1))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Common tile formats' : locale === 'es' ? 'Formatos comunes' : 'Formatos comuns'}
              </span>
              <span className="pg-control-readout">
                {tileW} × {tileL} cm
              </span>
            </div>
            <div className="pg-pill-grid">
              {TILE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setTileW(p.w)
                    setTileL(p.l)
                    setBoxM2(p.box)
                  }}
                  className={tileW === p.w && tileL === p.l ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="fl-box" className="pg-control-label">
                {locale === 'en' ? 'Coverage per box (m²)' : locale === 'es' ? 'Rendimiento por caja (m²)' : 'Rendimento da caixa (m²)'}
              </label>
              <span className="pg-control-readout">{formatDecimal(boxM2, 2, locale)} m²</span>
            </div>
            <div className="pg-stepper-row">
              <input
                id="fl-box"
                type="number"
                min={0.2}
                max={10}
                step={0.01}
                value={boxM2}
                onChange={(e) => setBoxM2(Math.max(0.2, Number(e.target.value) || 1.44))}
                className="pg-num-input"
              />
              <span style={{ fontSize: '0.82rem', color: 'var(--pg-tool-muted)' }}>
                {locale === 'en' ? 'Printed on the box' : locale === 'es' ? 'Impreso en la caja' : 'Ex.: 1,44 m² ou 2,02 m²'}
              </span>
            </div>
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Laying pattern (cutting waste)' : locale === 'es' ? 'Patrón de colocación' : 'Paginação (margem de corte)'}
              </span>
              <span className="pg-control-readout">+{res.wastePct}%</span>
            </div>
            <div className="pg-pill-grid">
              {(['straight', 'diagonal', 'herringbone'] as FlooringLayoutPattern[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPattern(p)}
                  className={pattern === p ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {patternLabel(p)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Shopping list' : locale === 'es' ? 'Lista de compra' : 'Lista de compra sugerida'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? `Always buy all boxes from the same shade/batch (tonality) and keep 1 spare box for future repairs.`
              : locale === 'es'
                ? `Compre todas las cajas del mismo lote/tono y guarde 1 caja extra para futuras reparaciones.`
                : `Compre todas as caixas no mesmo lote e tonalidade e guarde algumas peças de reserva para reparos futuros.`}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Boxes to buy' : locale === 'es' ? 'Cajas a comprar' : 'Caixas para comprar'}
              </span>
              <span className="pg-kpi-value">{res.boxesNeeded}</span>
              <span className="pg-kpi-sub">{formatDecimal(res.totalBoughtM2, 2, locale)} m² comprados</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Estimated tiles' : locale === 'es' ? 'Piezas estimadas' : 'Peças estimadas'}
              </span>
              <span className="pg-kpi-value">{res.tilesNeeded}</span>
              <span className="pg-kpi-sub">
                {formatDecimal(res.totalAreaWithWasteM2, 2, locale)} m² com +{res.wastePct}%
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Mortar bags (20 kg)' : locale === 'es' ? 'Sacos pegamento (20 kg)' : 'Argamassa (sacos 20 kg)'}
              </span>
              <span className="pg-kpi-value">{res.mortarBags20kg}</span>
              <span className="pg-kpi-sub">
                {res.mortarKgPerM2} kg/m² {res.mortarKgPerM2 === 8 ? '(dupla colagem)' : ''}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Estimated grout' : locale === 'es' ? 'Fragua estimada' : 'Rejunte estimado'}
              </span>
              <span className="pg-kpi-value">{formatDecimal(res.groutKg, 1, locale)} kg</span>
              <span className="pg-kpi-sub">
                {locale === 'en' ? 'Varies by joint width' : locale === 'es' ? 'Varía según junta' : 'Varia com a junta (mm)'}
              </span>
            </div>
          </div>

          <div className="pg-actions-row">
            <button type="button" onClick={handleCopy} className="pg-btn-teal">
              {copied
                ? locale === 'en'
                  ? 'List copied'
                  : locale === 'es'
                    ? 'Lista copiada'
                    : 'Lista copiada'
                : locale === 'en'
                  ? 'Copy shopping list'
                  : locale === 'es'
                    ? 'Copiar lista'
                    : 'Copiar lista de compra'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en'
            ? 'Compare laying patterns'
            : locale === 'es'
              ? 'Comparativa por tipo de colocación'
              : 'Comparativo por tipo de paginação'}
        </h2>
        <div className="pg-table-wrap">
          <table className="pg-tool-table">
            <thead>
              <tr>
                <th>{locale === 'en' ? 'Pattern' : locale === 'es' ? 'Patrón' : 'Paginação'}</th>
                <th>{locale === 'en' ? 'Waste' : locale === 'es' ? 'Pérdida' : 'Perda'}</th>
                <th>{locale === 'en' ? 'Total m²' : locale === 'es' ? 'Total m²' : 'Área total'}</th>
                <th>{locale === 'en' ? 'Boxes' : locale === 'es' ? 'Cajas' : 'Caixas'}</th>
                <th>{locale === 'en' ? 'Mortar (20 kg)' : locale === 'es' ? 'Pegamento' : 'Argamassa (20 kg)'}</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row) => (
                <tr key={row.pattern} className={row.pattern === pattern ? 'is-selected' : undefined}>
                  <td>
                    <strong>{patternLabel(row.pattern)}</strong>
                  </td>
                  <td>+{row.result.wastePct}%</td>
                  <td>{formatDecimal(row.result.totalAreaWithWasteM2, 2, locale)} m²</td>
                  <td>{row.result.boxesNeeded}</td>
                  <td>{row.result.mortarBags20kg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
