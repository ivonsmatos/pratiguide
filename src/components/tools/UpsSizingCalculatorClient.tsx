'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateUpsSizing } from '@/lib/toolsMath'

const LOAD_PRESETS = [
  { w: 45, pt: 'Modem + Mini PC (45 W)', en: 'Router + Mini PC (45 W)', es: 'Router + Mini PC (45 W)' },
  { w: 85, pt: 'NAS 4 baias + rede (85 W)', en: '4-Bay NAS + router (85 W)', es: 'NAS 4 bahías + red (85 W)' },
  { w: 180, pt: 'Homelab + switch PoE (180 W)', en: 'Homelab + PoE switch (180 W)', es: 'Homelab + PoE (180 W)' },
  { w: 350, pt: 'Desktop + monitor (350 W)', en: 'Desktop + monitor (350 W)', es: 'PC + monitor (350 W)' },
]

export function UpsSizingCalculatorClient({ locale }: { locale: Locale }) {
  const [loadWatts, setLoadWatts] = useState(85)
  const [powerFactor, setPowerFactor] = useState(0.6)
  const [targetMinutes, setTargetMinutes] = useState(20)
  const [headroomPct, setHeadroomPct] = useState(25)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () => calculateUpsSizing({ loadWatts, powerFactor, targetMinutes, headroomPct }),
    [loadWatts, powerFactor, targetMinutes, headroomPct],
  )

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide UPS Sizing (${loadWatts} W load, ${targetMinutes} min runtime, PF ${powerFactor}):`,
        `- Minimum rating (+${headroomPct}% headroom): ${res.minimumVa} VA (${res.requiredWattsWithHeadroom} W)`,
        `- Recommended UPS tier: ${res.recommendedVa} VA`,
        `- Battery bank needed: ~${res.recommendedBatteryAh12V} Ah at 12V (~${res.batteries7AhCount} × 12V 7Ah)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de UPS/Nobreak PratiGuide (${loadWatts} W, ${targetMinutes} min, FP ${powerFactor}):`,
        `- Mínimo (+${headroomPct}% margen): ${res.minimumVa} VA (${res.requiredWattsWithHeadroom} W)`,
        `- UPS comercial sugerido: ${res.recommendedVa} VA`,
        `- Batería estimada: ~${res.recommendedBatteryAh12V} Ah a 12V (~${res.batteries7AhCount} × 12V 7Ah)`,
      ].join('\n')
    }
    return [
      `Dimensionamento de Nobreak (UPS) PratiGuide (${loadWatts} W, ${targetMinutes} min, FP ${powerFactor}):`,
      `- Potência mínima (+${headroomPct}% folga): ${res.minimumVa} VA (${res.requiredWattsWithHeadroom} W)`,
      `- Nobreak comercial recomendado: ${res.recommendedVa} VA`,
      `- Banco de bateria estimado: ~${res.recommendedBatteryAh12V} Ah em 12V (~${res.batteries7AhCount} × 12V 7Ah)`,
    ].join('\n')
  }, [loadWatts, targetMinutes, powerFactor, headroomPct, res, locale])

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
    <div className="pg-tool-workspace">
      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Protected equipment load' : locale === 'es' ? 'Carga a proteger' : 'Carga ligada no nobreak'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Sum the average watts of your NAS, mini PC, modem and router. Never plug laser printers into a UPS battery outlet.'
            : locale === 'es'
              ? 'Sume los vatios de su NAS, mini PC y router. Nunca conecte impresoras láser al UPS.'
              : 'Some o consumo em watts do NAS, mini PC, modem e roteador. Nunca ligue impressora laser ou estabilizador no nobreak.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-pill-grid">
            {LOAD_PRESETS.map((p) => (
              <button
                key={p.w}
                type="button"
                onClick={() => setLoadWatts(p.w)}
                className={loadWatts === p.w ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {p[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ups-w" className="pg-control-label">
              {locale === 'en' ? 'Total load (Watts)' : locale === 'es' ? 'Carga total (Watts)' : 'Consumo total (Watts)'}
            </label>
            <span className="pg-control-readout">{loadWatts} W</span>
          </div>
          <div className="pg-stepper-row">
            <input
              type="range"
              min={15}
              max={1000}
              step={5}
              value={Math.min(1000, loadWatts)}
              onChange={(e) => setLoadWatts(Number(e.target.value))}
              className="pg-slider"
              aria-label="Watts"
            />
            <input
              id="ups-w"
              type="number"
              min={10}
              max={3000}
              value={loadWatts}
              onChange={(e) => setLoadWatts(Math.max(10, Number(e.target.value) || 10))}
              className="pg-num-input"
            />
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'Target runtime (minutes)' : locale === 'es' ? 'Autonomía deseada (min)' : 'Tempo de bateria desejado'}
            </span>
            <span className="pg-control-readout">{targetMinutes} min</span>
          </div>
          <div className="pg-pill-grid">
            {[10, 15, 20, 30, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTargetMinutes(m)}
                className={targetMinutes === m ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {m} min
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'UPS power factor (PF)' : locale === 'es' ? 'Factor de potencia (FP)' : 'Fator de potência do nobreak'}
            </span>
            <span className="pg-control-readout">{formatDecimal(powerFactor, 2, locale)}</span>
          </div>
          <div className="pg-pill-grid">
            {[
              { val: 0.5, pt: '0,5 (básico)', en: '0.5 (entry)', es: '0,5 (básico)' },
              { val: 0.6, pt: '0,6 (SOHO padrão)', en: '0.6 (typical SOHO)', es: '0,6 (estándar)' },
              { val: 0.7, pt: '0,7 (senoidal)', en: '0.7 (sinewave)', es: '0,7 (senoidal)' },
              { val: 0.8, pt: '0,8 (profissional)', en: '0.8 (pro)', es: '0,8 (pro)' },
            ].map((pf) => (
              <button
                key={pf.val}
                type="button"
                onClick={() => setPowerFactor(pf.val)}
                className={powerFactor === pf.val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {pf[locale]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Recommended UPS & battery' : locale === 'es' ? 'UPS y batería recomendados' : 'Nobreak e bateria recomendados'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'For NAS or servers with active PFC power supplies, prefer a pure sinewave UPS with USB port for automatic NUT shutdown.'
            : locale === 'es'
              ? 'Para NAS o servidores con fuente PFC activa, prefiera un UPS senoidal puro con puerto USB para apagado automático.'
              : 'Para NAS ou PCs com fonte PFC ativa, prefira nobreak senoidal puro com porta USB para desligamento automático seguro via NUT.'}
        </p>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Recommended UPS' : locale === 'es' ? 'UPS sugerido' : 'Nobreak sugerido'}
            </span>
            <span className="pg-kpi-value">{res.recommendedVa} VA</span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? `Min. ${res.minimumVa} VA (+${headroomPct}%)` : locale === 'es' ? `Mín. ${res.minimumVa} VA (+${headroomPct}%)` : `Mínimo ${res.minimumVa} VA (+${headroomPct}% folga)`}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Real watts needed' : locale === 'es' ? 'Watts reales' : 'Watts reais necessários'}
            </span>
            <span className="pg-kpi-value">{res.requiredWattsWithHeadroom} W</span>
            <span className="pg-kpi-sub">FP {formatDecimal(powerFactor, 2, locale)}</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Battery capacity (12V)' : locale === 'es' ? 'Batería (12V)' : 'Bateria estimada (12V)'}
            </span>
            <span className="pg-kpi-value">{res.recommendedBatteryAh12V} Ah</span>
            <span className="pg-kpi-sub">~{res.batteries7AhCount} × 12V 7Ah</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Stored energy' : locale === 'es' ? 'Energía requerida' : 'Energia necessária'}
            </span>
            <span className="pg-kpi-value">{res.energyNeededWh} Wh</span>
            <span className="pg-kpi-sub">
              {targetMinutes} min ({locale === 'en' ? '85% inv. eff.' : '85% efic. inversor'})
            </span>
          </div>
        </div>

        <div className="pg-actions-row">
          <button type="button" onClick={handleCopy} className="pg-btn-teal">
            {copied
              ? locale === 'en'
                ? 'Summary copied'
                : locale === 'es'
                  ? 'Resumen copiado'
                  : 'Resumo copiado'
              : locale === 'en'
                ? 'Copy UPS summary'
                : locale === 'es'
                  ? 'Copiar resumen'
                  : 'Copiar resumo'}
          </button>
        </div>
      </section>
    </div>
  )
}
