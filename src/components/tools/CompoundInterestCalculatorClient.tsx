'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateCompoundInterest } from '@/lib/toolsMath'

export function CompoundInterestCalculatorClient({ locale }: { locale: Locale }) {
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? 'US$' : 'R$'
  const [initialAmount, setInitialAmount] = useState(5000)
  const [monthlyContribution, setMonthlyContribution] = useState(500)
  const [annualRatePct, setAnnualRatePct] = useState(10.5)
  const [years, setYears] = useState(10)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () => calculateCompoundInterest({ initialAmount, monthlyContribution, annualRatePct, years }),
    [initialAmount, monthlyContribution, annualRatePct, years],
  )

  const fmt = (v: number) =>
    `${currency} ${v.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Compound Interest (${fmt(initialAmount)} initial + ${fmt(monthlyContribution)}/mo at ${annualRatePct}%/yr for ${years} years):`,
        `- Final balance: ${fmt(res.finalBalance)}`,
        `- Total invested: ${fmt(res.totalInvested)}`,
        `- Total interest earned: ${fmt(res.totalInterest)} (${res.interestSharePct}% of final balance)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Interés Compuesto PratiGuide (${fmt(initialAmount)} inicial + ${fmt(monthlyContribution)}/mes al ${annualRatePct}%/año por ${years} años):`,
        `- Monto final: ${fmt(res.finalBalance)}`,
        `- Total aportado: ${fmt(res.totalInvested)}`,
        `- Intereses ganados: ${fmt(res.totalInterest)} (${res.interestSharePct}% del total)`,
      ].join('\n')
    }
    return [
      `Simulação de Juros Compostos PratiGuide (${fmt(initialAmount)} inicial + ${fmt(monthlyContribution)}/mês a ${annualRatePct}% a.a. por ${years} anos):`,
      `- Valor final acumulado: ${fmt(res.finalBalance)}`,
      `- Total investido: ${fmt(res.totalInvested)}`,
      `- Total em juros: ${fmt(res.totalInterest)} (${res.interestSharePct}% do montante final)`,
    ].join('\n')
  }, [initialAmount, monthlyContribution, annualRatePct, years, res, locale])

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
            {locale === 'en' ? 'Investment parameters' : locale === 'es' ? 'Datos de la simulación' : 'Parâmetros da simulação'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Uses effective monthly compounding: (1 + annual rate)^(1/12) - 1.'
              : locale === 'es'
                ? 'Usa tasa mensual equivalente efectiva: (1 + tasa anual)^(1/12) - 1.'
                : 'Usa taxa mensal equivalente efetiva: (1 + taxa anual)^(1/12) - 1.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="ci-init" className="pg-control-label">
                {locale === 'en' ? `Initial amount (${currency})` : locale === 'es' ? `Monto inicial (${currency})` : `Valor inicial (${currency})`}
              </label>
              <span className="pg-control-readout">{fmt(initialAmount)}</span>
            </div>
            <input
              id="ci-init"
              type="number"
              min={0}
              step={500}
              value={initialAmount}
              onChange={(e) => setInitialAmount(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
              style={{ width: '100%' }}
            />
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="ci-mo" className="pg-control-label">
                {locale === 'en' ? `Monthly contribution (${currency})` : locale === 'es' ? `Aporte mensual (${currency})` : `Aporte mensal (${currency})`}
              </label>
              <span className="pg-control-readout">{fmt(monthlyContribution)}</span>
            </div>
            <input
              id="ci-mo"
              type="number"
              min={0}
              step={100}
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
              style={{ width: '100%' }}
            />
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="ci-rate" className="pg-control-label">
                {locale === 'en' ? 'Annual interest rate (%)' : locale === 'es' ? 'Tasa anual (%)' : 'Taxa de juros anual (% a.a.)'}
              </label>
              <span className="pg-control-readout">{formatDecimal(annualRatePct, 2, locale)}%</span>
            </div>
            <div className="pg-stepper-row">
              <input
                type="range"
                min={1}
                max={25}
                step={0.5}
                value={Math.min(25, annualRatePct)}
                onChange={(e) => setAnnualRatePct(Number(e.target.value))}
                className="pg-slider"
                aria-label="Annual rate"
              />
              <input
                id="ci-rate"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={annualRatePct}
                onChange={(e) => setAnnualRatePct(Math.max(0, Number(e.target.value) || 0))}
                className="pg-num-input"
              />
            </div>
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Time horizon' : locale === 'es' ? 'Plazo' : 'Prazo (anos)'}</span>
              <span className="pg-control-readout">{years} anos</span>
            </div>
            <div className="pg-pill-grid">
              {[3, 5, 10, 15, 20, 30].map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYears(y)}
                  className={years === y ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {y} {locale === 'en' ? 'yrs' : 'anos'}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'Projected growth' : locale === 'es' ? 'Proyección acumulada' : 'Resultado acumulado'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? `Effective monthly rate: ${formatDecimal(res.monthlyRatePct, 2, locale)}%/mo.`
              : locale === 'es'
                ? `Tasa mensual efectiva: ${formatDecimal(res.monthlyRatePct, 2, locale)}%/mes.`
                : `Taxa mensal equivalente: ${formatDecimal(res.monthlyRatePct, 2, locale)}% ao mês.`}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">{locale === 'en' ? 'Final balance' : locale === 'es' ? 'Monto final' : 'Valor total final'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.2rem' }}>
                {fmt(res.finalBalance)}
              </span>
              <span className="pg-kpi-sub">{years} anos</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Total interest' : locale === 'es' ? 'Intereses ganados' : 'Total em juros'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.2rem' }}>
                {fmt(res.totalInterest)}
              </span>
              <span className="pg-kpi-sub">{res.interestSharePct}% do total</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Total invested' : locale === 'es' ? 'Total invertido' : 'Total investido'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {fmt(res.totalInvested)}
              </span>
              <span className="pg-kpi-sub">{locale === 'en' ? 'Principal + deposits' : 'Inicial + aportes'}</span>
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
                  ? 'Copy projection'
                  : locale === 'es'
                    ? 'Copiar proyección'
                    : 'Copiar simulação'}
            </button>
          </div>
        </section>
      </div>

      <section className="pg-tool-card" style={{ marginTop: 22 }}>
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Year-by-year evolution' : locale === 'es' ? 'Evolución año por año' : 'Evolução ano a ano'}
        </h2>
        <div className="pg-table-wrap">
          <table className="pg-tool-table">
            <thead>
              <tr>
                <th>{locale === 'en' ? 'Year' : 'Ano'}</th>
                <th>{locale === 'en' ? 'Invested' : locale === 'es' ? 'Aportado' : 'Investido'}</th>
                <th>{locale === 'en' ? 'Interest' : locale === 'es' ? 'Intereses' : 'Juros'}</th>
                <th>{locale === 'en' ? 'Balance' : locale === 'es' ? 'Saldo' : 'Acumulado'}</th>
              </tr>
            </thead>
            <tbody>
              {res.rows.map((r) => (
                <tr key={r.year}>
                  <td>
                    <strong>{r.year}</strong>
                  </td>
                  <td>{fmt(r.totalInvested)}</td>
                  <td>{fmt(r.totalInterest)}</td>
                  <td>
                    <strong>{fmt(r.balance)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
