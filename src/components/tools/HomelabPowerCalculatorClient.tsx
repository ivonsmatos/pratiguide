'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateHomelabPower } from '@/lib/toolsMath'

const HARDWARE_PRESETS = [
  { watts: 10, pt: 'Mini PC N100 (10 W)', en: 'N100 Mini PC (10 W)', es: 'Mini PC N100 (10 W)' },
  { watts: 22, pt: 'Mini PC + 1 HDD (22 W)', en: 'Mini PC + 1 HDD (22 W)', es: 'Mini PC + 1 HDD (22 W)' },
  { watts: 35, pt: 'NAS 4 baias (35 W)', en: '4-Bay NAS (35 W)', es: 'NAS 4 bahías (35 W)' },
  { watts: 85, pt: 'PC antigo (85 W)', en: 'Old PC (85 W)', es: 'PC antiguo (85 W)' },
  { watts: 150, pt: 'Servidor torre (150 W)', en: 'Tower server (150 W)', es: 'Servidor torre (150 W)' },
]

export function HomelabPowerCalculatorClient({ locale }: { locale: Locale }) {
  const defaultRate = locale === 'en' ? 0.16 : locale === 'es' ? 0.2 : 0.92
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? '€' : 'R$'

  const [watts, setWatts] = useState(35)
  const [hoursPerDay, setHoursPerDay] = useState(24)
  const [ratePerKwh, setRatePerKwh] = useState(defaultRate)
  const [overheadPct, setOverheadPct] = useState(0)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () => calculateHomelabPower({ watts, hoursPerDay, ratePerKwh, overheadPct }),
    [watts, hoursPerDay, ratePerKwh, overheadPct],
  )

  const fmtMoney = (v: number) => `${currency} ${formatDecimal(v, 2, locale)}`

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Homelab Power Cost (${formatDecimal(res.effectiveWatts, 1, locale)} W effective, ${hoursPerDay} h/day at ${currency} ${formatDecimal(ratePerKwh, 2, locale)}/kWh):`,
        `- Monthly: ${formatDecimal(res.kwhPerMonth, 1, locale)} kWh (${fmtMoney(res.costPerMonth)}/month)`,
        `- Yearly: ${formatDecimal(res.kwhPerYear, 0, locale)} kWh (${fmtMoney(res.costPerYear)}/year)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Costo Eléctrico Homelab PratiGuide (${formatDecimal(res.effectiveWatts, 1, locale)} W efectivos, ${hoursPerDay} h/día a ${currency} ${formatDecimal(ratePerKwh, 2, locale)}/kWh):`,
        `- Mensual: ${formatDecimal(res.kwhPerMonth, 1, locale)} kWh (${fmtMoney(res.costPerMonth)}/mes)`,
        `- Anual: ${formatDecimal(res.kwhPerYear, 0, locale)} kWh (${fmtMoney(res.costPerYear)}/año)`,
      ].join('\n')
    }
    return [
      `Custo de Energia do Homelab PratiGuide (${formatDecimal(res.effectiveWatts, 1, locale)} W efetivos, ${hoursPerDay} h/dia a ${currency} ${formatDecimal(ratePerKwh, 2, locale)}/kWh):`,
      `- Mensal: ${formatDecimal(res.kwhPerMonth, 1, locale)} kWh (${fmtMoney(res.costPerMonth)}/mês)`,
      `- Anual: ${formatDecimal(res.kwhPerYear, 0, locale)} kWh (${fmtMoney(res.costPerYear)}/ano)`,
    ].join('\n')
  }, [res, hoursPerDay, ratePerKwh, currency, locale])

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
            {locale === 'en'
              ? 'Power consumption & tariff'
              : locale === 'es'
                ? 'Consumo eléctrico y tarifa'
                : 'Consumo e tarifa de energia'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Enter average load in watts (measured at the wall with a smart plug or estimated) and your electricity tariff.'
              : locale === 'es'
                ? 'Ingrese el consumo medio en vatios (medido en el enchufe o estimado) y su tarifa de kWh.'
                : 'Informe o consumo médio em watts (medido na tomada com tomada inteligente ou estimado) e a tarifa do kWh.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Quick presets' : locale === 'es' ? 'Perfiles rápidos' : 'Perfis rápidos'}
              </span>
            </div>
            <div className="pg-pill-grid">
              {HARDWARE_PRESETS.map((p) => (
                <button
                  key={p.watts}
                  type="button"
                  onClick={() => setWatts(p.watts)}
                  className={watts === p.watts ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="hl-watts" className="pg-control-label">
                {locale === 'en' ? 'Average load (Watts)' : locale === 'es' ? 'Consumo medio (Watts)' : 'Consumo médio (Watts)'}
              </label>
              <span className="pg-control-readout">{watts} W</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={5}
                max={300}
                step={1}
                value={Math.min(300, watts)}
                onChange={(e) => setWatts(Number(e.target.value))}
                className="pg-slider"
                aria-label="Watts"
              />
              <input
                id="hl-watts"
                type="number"
                min={1}
                max={3000}
                value={watts}
                onChange={(e) => setWatts(Math.max(1, Number(e.target.value) || 1))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="hl-rate" className="pg-control-label">
                {locale === 'en'
                  ? `Electricity rate (${currency}/kWh)`
                  : locale === 'es'
                    ? `Tarifa eléctrica (${currency}/kWh)`
                    : `Tarifa de energia (${currency}/kWh com impostos)`}
              </label>
              <span className="pg-control-readout">
                {currency} {formatDecimal(ratePerKwh, 2, locale)}
              </span>
            </div>
            <div className="pg-stepper-row">
              <input
                id="hl-rate"
                type="number"
                min={0.01}
                max={20}
                step={0.05}
                value={ratePerKwh}
                onChange={(e) => setRatePerKwh(Math.max(0.01, Number(e.target.value) || 0.01))}
                className="pg-num-input"
              />
              <span style={{ fontSize: '0.82rem', color: 'var(--pg-tool-muted)' }}>
                {locale === 'en'
                  ? 'Check total bill / total kWh'
                  : locale === 'es'
                    ? 'Divida total factura / kWh totales'
                    : 'Dica: valor total da conta ÷ kWh'}
              </span>
            </div>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'Daily uptime' : locale === 'es' ? 'Horas por día' : 'Horas ligado por dia'}
              </span>
              <span className="pg-control-readout">{hoursPerDay} h/dia</span>
            </div>
            <div className="pg-pill-grid">
              {[8, 12, 16, 24].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHoursPerDay(h)}
                  className={hoursPerDay === h ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {h} h{h === 24 ? ' (24/7)' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <div className="pg-control-header">
              <span className="pg-control-label">
                {locale === 'en' ? 'UPS / PSU overhead' : locale === 'es' ? 'Pérdida de fuente / UPS' : 'Perda de fonte / nobreak'}
              </span>
              <span className="pg-control-readout">+{overheadPct}%</span>
            </div>
            <div className="pg-pill-grid">
              {[
                { val: 0, pt: '0% (medido na tomada)', en: '0% (wall plug)', es: '0% (enchufe)' },
                { val: 10, pt: '+10% (fonte + UPS)', en: '+10% (PSU + UPS)', es: '+10% (fuente + UPS)' },
                { val: 20, pt: '+20% (nobreak antigo)', en: '+20% (older UPS)', es: '+20% (UPS antiguo)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setOverheadPct(opt.val)}
                  className={overheadPct === opt.val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {opt[locale]}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Estimated energy bill' : locale === 'es' ? 'Costo estimado' : 'Custo estimado na conta de luz'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? `Effective draw: ${formatDecimal(res.effectiveWatts, 1, locale)} W (${formatDecimal(res.kwhPerDay, 2, locale)} kWh/day).`
              : locale === 'es'
                ? `Consumo efectivo: ${formatDecimal(res.effectiveWatts, 1, locale)} W (${formatDecimal(res.kwhPerDay, 2, locale)} kWh/día).`
                : `Consumo efetivo: ${formatDecimal(res.effectiveWatts, 1, locale)} W (${formatDecimal(res.kwhPerDay, 2, locale)} kWh/dia).`}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Monthly cost' : locale === 'es' ? 'Costo mensual' : 'Custo por mês'}
              </span>
              <span className="pg-kpi-value">{fmtMoney(res.costPerMonth)}</span>
              <span className="pg-kpi-sub">{formatDecimal(res.kwhPerMonth, 1, locale)} kWh / mês</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Yearly cost' : locale === 'es' ? 'Costo anual' : 'Custo por ano'}
              </span>
              <span className="pg-kpi-value">{fmtMoney(res.costPerYear)}</span>
              <span className="pg-kpi-sub">{formatDecimal(res.kwhPerYear, 0, locale)} kWh / ano</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Daily cost' : locale === 'es' ? 'Costo diario' : 'Custo por dia'}
              </span>
              <span className="pg-kpi-value">{fmtMoney(res.costPerDay)}</span>
              <span className="pg-kpi-sub">{hoursPerDay} h/dia</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">
                {locale === 'en' ? '3-year energy TCO' : locale === 'es' ? 'Energía en 3 años' : 'Energia em 3 anos'}
              </span>
              <span className="pg-kpi-value">{fmtMoney(res.costPerYear * 3)}</span>
              <span className="pg-kpi-sub">
                {locale === 'en' ? 'Helps compare buying a mini PC' : locale === 'es' ? 'Útil para evaluar un Mini PC' : 'Ajuda a decidir troca por mini PC'}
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
                  ? 'Copy cost summary'
                  : locale === 'es'
                    ? 'Copiar resumen'
                    : 'Copiar resumo'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en'
            ? 'Compare against common homelab setups'
            : locale === 'es'
              ? 'Comparativa con equipos típicos de homelab'
              : 'Comparativo: mini PC vs NAS vs PC antigo'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Difference per year compared to your current load at the same tariff.'
            : locale === 'es'
              ? 'Diferencia anual respecto a su configuración actual con la misma tarifa.'
              : 'Diferença anual na conta de luz em relação ao seu consumo atual com a mesma tarifa.'}
        </p>

        <div className="pg-table-wrap">
          <table className="pg-tool-table">
            <thead>
              <tr>
                <th>{locale === 'en' ? 'Hardware profile' : locale === 'es' ? 'Perfil' : 'Equipamento'}</th>
                <th>kWh / mês</th>
                <th>{locale === 'en' ? 'Month' : locale === 'es' ? 'Mes' : 'Mês'}</th>
                <th>{locale === 'en' ? 'Year' : locale === 'es' ? 'Año' : 'Ano'}</th>
                <th>{locale === 'en' ? 'Annual diff' : locale === 'es' ? 'Diferencia anual' : 'Diferença / ano'}</th>
              </tr>
            </thead>
            <tbody>
              {res.benchmarks.map((b) => {
                const saves = b.deltaYear < -0.5
                const costsMore = b.deltaYear > 0.5
                return (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.label[locale]}</strong>
                    </td>
                    <td>{formatDecimal(b.kwhPerMonth, 1, locale)}</td>
                    <td>{fmtMoney(b.costPerMonth)}</td>
                    <td>{fmtMoney(b.costPerYear)}</td>
                    <td>
                      <span
                        className={
                          saves
                            ? 'pg-badge pg-badge-teal-soft'
                            : costsMore
                              ? 'pg-badge pg-badge-warn-soft'
                              : 'pg-badge pg-badge-muted'
                        }
                      >
                        {saves
                          ? `-${fmtMoney(Math.abs(b.deltaYear))}`
                          : costsMore
                            ? `+${fmtMoney(b.deltaYear)}`
                            : fmtMoney(0)}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
