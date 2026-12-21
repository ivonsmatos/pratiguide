'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateAcBtu, type SunExposure } from '@/lib/toolsMath'

const ROOM_PRESETS = [
  { m2: 12, pt: 'Quarto pequeno (12 m²)', en: 'Small bedroom (12 m²)', es: 'Dormitorio (12 m²)' },
  { m2: 18, pt: 'Quarto casal (18 m²)', en: 'Master bedroom (18 m²)', es: 'Habitación (18 m²)' },
  { m2: 25, pt: 'Sala média (25 m²)', en: 'Living room (25 m²)', es: 'Sala media (25 m²)' },
  { m2: 40, pt: 'Sala ampla (40 m²)', en: 'Large lounge (40 m²)', es: 'Salón grande (40 m²)' },
]

export function AcBtuCalculatorClient({ locale }: { locale: Locale }) {
  const [areaM2, setAreaM2] = useState(15)
  const [sunExposure, setSunExposure] = useState<SunExposure>('morning')
  const [people, setPeople] = useState(2)
  const [electronics, setElectronics] = useState(1)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () => calculateAcBtu({ areaM2, sunExposure, people, electronics }),
    [areaM2, sunExposure, people, electronics],
  )

  const fmtInt = (n: number) => n.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR')

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide AC BTU Sizing (${areaM2} m², ${people} people, ${electronics} electronics):`,
        `- Calculated load: ${fmtInt(res.totalBtu)} BTU/h`,
        `- Recommended commercial AC: ${fmtInt(res.recommendedBtu)} BTU/h (Inverter)`,
        `- Typical Inverter electrical draw: ~${res.estimatedDrawWatts} W`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de BTU PratiGuide (${areaM2} m², ${people} personas, ${electronics} equipos):`,
        `- Carga térmica calculada: ${fmtInt(res.totalBtu)} BTU/h`,
        `- Equipo comercial recomendado: ${fmtInt(res.recommendedBtu)} BTU/h (Inverter)`,
        `- Consumo eléctrico típico Inverter: ~${res.estimatedDrawWatts} W`,
      ].join('\n')
    }
    return [
      `Cálculo de BTUs PratiGuide (${areaM2} m², ${people} pessoas, ${electronics} eletrônicos):`,
      `- Carga térmica calculada: ${fmtInt(res.totalBtu)} BTUs/h`,
      `- Aparelho comercial recomendado: ${fmtInt(res.recommendedBtu)} BTUs (Inverter)`,
      `- Consumo elétrico estimado (Inverter): ~${res.estimatedDrawWatts} W`,
    ].join('\n')
  }, [areaM2, people, electronics, res, locale])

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
          {locale === 'en' ? 'Room characteristics' : locale === 'es' ? 'Datos del ambiente' : 'Dados do ambiente'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Multiply width × length to get room area in m² and adjust sun exposure, occupants and heat-generating devices.'
            : locale === 'es'
              ? 'Multiplique ancho × largo para obtener m² y ajuste exposición solar, personas y equipos.'
              : 'Multiplique largura × comprimento do cômodo e informe incidência de sol, pessoas e eletrônicos.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-pill-grid">
            {ROOM_PRESETS.map((p) => (
              <button
                key={p.m2}
                type="button"
                onClick={() => setAreaM2(p.m2)}
                className={areaM2 === p.m2 ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {p[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ac-area" className="pg-control-label">
              {locale === 'en' ? 'Room area (m²)' : locale === 'es' ? 'Área (m²)' : 'Área do cômodo (m²)'}
            </label>
            <span className="pg-control-readout">{areaM2} m²</span>
          </div>
          <div className="pg-stepper-row">
            <input
              type="range"
              min={6}
              max={80}
              step={1}
              value={Math.min(80, areaM2)}
              onChange={(e) => setAreaM2(Number(e.target.value))}
              className="pg-slider"
              aria-label="m2"
            />
            <input
              id="ac-area"
              type="number"
              min={4}
              max={300}
              value={areaM2}
              onChange={(e) => setAreaM2(Math.max(4, Number(e.target.value) || 4))}
              className="pg-num-input"
            />
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'Sun exposure' : locale === 'es' ? 'Exposición al sol' : 'Incidência de sol'}
            </span>
            <span className="pg-control-readout">{res.btuPerM2} BTU/m²</span>
          </div>
          <div className="pg-pill-grid">
            {[
              { id: 'low' as const, pt: 'Sombra / pouco sol', en: 'Shaded / low sun', es: 'Sombra / poco sol' },
              { id: 'morning' as const, pt: 'Sol da manhã', en: 'Morning sun', es: 'Sol de mañana' },
              { id: 'afternoon' as const, pt: 'Sol forte da tarde', en: 'Strong afternoon sun', es: 'Sol fuerte de tarde' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSunExposure(s.id)}
                className={sunExposure === s.id ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {s[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ac-people" className="pg-control-label">
              {locale === 'en' ? 'People in room' : locale === 'es' ? 'Personas habituales' : 'Pessoas no ambiente'}
            </label>
            <span className="pg-control-readout">{people}</span>
          </div>
          <input
            id="ac-people"
            type="number"
            min={1}
            max={40}
            value={people}
            onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))}
            className="pg-num-input"
          />
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <div className="pg-control-header">
            <label htmlFor="ac-elec" className="pg-control-label">
              {locale === 'en' ? 'Heat-emitting electronics (TV, PC)' : locale === 'es' ? 'Equipos (TV, PC)' : 'Eletrônicos (TV, PC, monitores)'}
            </label>
            <span className="pg-control-readout">{electronics}</span>
          </div>
          <input
            id="ac-elec"
            type="number"
            min={0}
            max={30}
            value={electronics}
            onChange={(e) => setElectronics(Math.max(0, Number(e.target.value) || 0))}
            className="pg-num-input"
          />
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Recommended AC capacity' : locale === 'es' ? 'Capacidad recomendada' : 'Potência recomendada'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'An undersized AC runs at 100% non-stop and wastes electricity. Prefer an Inverter model at the recommended tier.'
            : locale === 'es'
              ? 'Un equipo subdimensionado trabaja al 100% todo el día y gasta más luz. Prefiera un modelo Inverter.'
              : 'Um aparelho subdimensionado trabalha no máximo sem desligar e gasta mais luz. Prefira tecnologia Inverter na faixa indicada.'}
        </p>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Commercial unit' : locale === 'es' ? 'Equipo sugerido' : 'Aparelho ideal'}
            </span>
            <span className="pg-kpi-value">{fmtInt(res.recommendedBtu)} BTU</span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? 'Inverter recommended' : locale === 'es' ? 'Inverter recomendado' : 'Recomendado Inverter'}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Calculated load' : locale === 'es' ? 'Carga calculada' : 'Carga térmica exata'}
            </span>
            <span className="pg-kpi-value">{fmtInt(res.totalBtu)}</span>
            <span className="pg-kpi-sub">BTU/h</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Est. electrical draw' : locale === 'es' ? 'Consumo est.' : 'Potência elétrica est.'}
            </span>
            <span className="pg-kpi-value">~{res.estimatedDrawWatts} W</span>
            <span className="pg-kpi-sub">
              ~{formatDecimal(res.estimatedDrawWatts / 1000, 2, locale)} kWh/h {locale === 'en' ? 'peak' : locale === 'es' ? 'pico' : 'pico'}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Breakdown' : locale === 'es' ? 'Desglose' : 'Composição'}
            </span>
            <span className="pg-kpi-value" style={{ fontSize: '0.95rem' }}>
              {fmtInt(res.baseBtu)} + {fmtInt(res.peopleBtu + res.electronicsBtu)}
            </span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? 'Area + people/devices' : locale === 'es' ? 'Área + personas/equipos' : 'Área + pessoas/eletrônicos'}
            </span>
          </div>
        </div>

        <div className="pg-actions-row">
          <button type="button" onClick={handleCopy} className="pg-btn-teal">
            {copied
              ? locale === 'en'
                ? 'Estimate copied'
                : locale === 'es'
                  ? 'Cálculo copiado'
                  : 'Resumo copiado'
              : locale === 'en'
                ? 'Copy BTU summary'
                : locale === 'es'
                  ? 'Copiar resumen'
                  : 'Copiar resumo'}
          </button>
        </div>
      </section>
    </div>
  )
}
