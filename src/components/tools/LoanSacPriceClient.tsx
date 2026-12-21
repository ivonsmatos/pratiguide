'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateLoanSacPrice } from '@/lib/toolsMath'

export function LoanSacPriceClient({ locale }: { locale: Locale }) {
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? 'US$' : 'R$'
  const [principal, setPrincipal] = useState(300000)
  const [annualRatePct, setAnnualRatePct] = useState(10.5)
  const [months, setMonths] = useState(240)
  const [extraMonthly, setExtraMonthly] = useState(500)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateLoanSacPrice({
        principal,
        annualRatePct,
        months,
        extraMonthlyAmortization: extraMonthly,
      }),
    [principal, annualRatePct, months, extraMonthly],
  )

  const fmt = (v: number) =>
    `${currency} ${v.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Loan Comparison (${fmt(principal)}, ${annualRatePct}%/yr, ${months} months):`,
        `- Fixed Payment (Price): ${fmt(res.pricePayment)}/mo | Total interest: ${fmt(res.priceTotalInterest)}`,
        `- Decreasing Payment (SAC): ${fmt(res.sacFirstPayment)} -> ${fmt(res.sacLastPayment)}/mo | Total interest: ${fmt(res.sacTotalInterest)}`,
        `- With +${fmt(extraMonthly)}/mo extra amortization (SAC): saves ${res.monthsSaved} months and ${fmt(res.interestSaved)} in interest`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Comparativa Préstamo PratiGuide (${fmt(principal)}, ${annualRatePct}%/año, ${months} meses):`,
        `- Cuota fija (Francés/Price): ${fmt(res.pricePayment)}/mes | Intereses: ${fmt(res.priceTotalInterest)}`,
        `- Cuota decreciente (Alemán/SAC): ${fmt(res.sacFirstPayment)} -> ${fmt(res.sacLastPayment)}/mes | Intereses: ${fmt(res.sacTotalInterest)}`,
        `- Con +${fmt(extraMonthly)}/mes extra: ahorra ${res.monthsSaved} meses y ${fmt(res.interestSaved)} en intereses`,
      ].join('\n')
    }
    return [
      `Comparativo Financiamento PratiGuide (${fmt(principal)}, ${annualRatePct}% a.a., ${months} meses):`,
      `- Tabela Price (parcela fixa): ${fmt(res.pricePayment)}/mês | Juros totais: ${fmt(res.priceTotalInterest)}`,
      `- Tabela SAC (decrescente): ${fmt(res.sacFirstPayment)} até ${fmt(res.sacLastPayment)}/mês | Juros totais: ${fmt(res.sacTotalInterest)}`,
      `- Com amortização extra de +${fmt(extraMonthly)}/mês na SAC: reduz ${res.monthsSaved} meses e economiza ${fmt(res.interestSaved)} em juros`,
    ].join('\n')
  }, [principal, annualRatePct, months, extraMonthly, res, locale])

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
            {locale === 'en' ? 'Loan details' : locale === 'es' ? 'Datos del préstamo' : 'Dados do financiamento'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? 'Compare fixed installments (Price) against constant amortization (SAC) and simulate extra monthly principal payments.'
              : locale === 'es'
                ? 'Compare sistema francés (cuota fija) vs alemán (amortización constante) y simule abonos extra mensuales.'
                : 'Compare Tabela SAC × Price lado a lado e veja quantos meses e reais de juros uma amortização extra mensal elimina.'}
          </p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="ln-p" className="pg-control-label">
                {locale === 'en' ? `Financed amount (${currency})` : locale === 'es' ? `Monto financiado (${currency})` : `Valor financiado (${currency})`}
              </label>
              <span className="pg-control-readout">{fmt(principal)}</span>
            </div>
            <input
              id="ln-p"
              type="number"
              min={1000}
              step={5000}
              value={principal}
              onChange={(e) => setPrincipal(Math.max(1000, Number(e.target.value) || 1000))}
              className="pg-num-input"
              style={{ width: '100%' }}
            />
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor="ln-r" className="pg-control-label">
                {locale === 'en' ? 'Annual interest rate (%)' : locale === 'es' ? 'Tasa anual (%)' : 'Taxa de juros efetiva (% a.a.)'}
              </label>
              <span className="pg-control-readout">{formatDecimal(annualRatePct, 2, locale)}%</span>
            </div>
            <input
              id="ln-r"
              type="number"
              min={0.5}
              max={60}
              step={0.25}
              value={annualRatePct}
              onChange={(e) => setAnnualRatePct(Math.max(0.5, Number(e.target.value) || 0.5))}
              className="pg-num-input"
              style={{ width: '100%' }}
            />
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <span className="pg-control-label">{locale === 'en' ? 'Term (months)' : locale === 'es' ? 'Plazo (meses)' : 'Prazo (meses)'}</span>
              <span className="pg-control-readout">
                {months} m ({formatDecimal(months / 12, 1, locale)} {locale === 'en' ? 'yrs' : 'anos'})
              </span>
            </div>
            <div className="pg-pill-grid">
              {[48, 60, 120, 240, 360].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonths(m)}
                  className={months === m ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                >
                  {m} m
                </button>
              ))}
            </div>
          </div>

          <div className="pg-control-block" style={{ marginBottom: 0 }}>
            <div className="pg-control-header">
              <label htmlFor="ln-ext" className="pg-control-label">
                {locale === 'en' ? `Extra monthly amortization (${currency})` : locale === 'es' ? `Amortización extra mensual (${currency})` : `Amortização extra mensal (${currency})`}
              </label>
              <span className="pg-control-readout">+{fmt(extraMonthly)}</span>
            </div>
            <input
              id="ln-ext"
              type="number"
              min={0}
              step={100}
              value={extraMonthly}
              onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
              style={{ width: '100%' }}
            />
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">
            {locale === 'en' ? 'SAC vs Price summary' : locale === 'es' ? 'Resumen comparativo' : 'Resumo SAC × Price'}
          </h2>
          <p className="pg-tool-card-sub">
            {locale === 'en'
              ? `Effective monthly rate: ${formatDecimal(res.monthlyRatePct, 2, locale)}%/mo.`
              : locale === 'es'
                ? `Tasa mensual equivalente: ${formatDecimal(res.monthlyRatePct, 2, locale)}%/mes.`
                : `Taxa mensal equivalente: ${formatDecimal(res.monthlyRatePct, 2, locale)}% ao mês.`}
          </p>

          <div className="pg-kpi-grid">
            <div className="pg-kpi-card is-highlight">
              <span className="pg-kpi-label">
                {locale === 'en' ? 'Interest saved (extra pay)' : locale === 'es' ? 'Ahorro en intereses' : 'Economia c/ amortização extra'}
              </span>
              <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
                {fmt(res.interestSaved)}
              </span>
              <span className="pg-kpi-sub">
                -{res.monthsSaved} {locale === 'en' ? 'months off term' : locale === 'es' ? 'meses menos' : 'meses de financiamento'}
              </span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'Price (fixed)' : locale === 'es' ? 'Cuota fija (Price)' : 'Price (parcela fixa)'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {fmt(res.pricePayment)}
              </span>
              <span className="pg-kpi-sub">Juros: {fmt(res.priceTotalInterest)}</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'SAC 1st installment' : locale === 'es' ? 'SAC 1ª cuota' : 'SAC (1ª parcela)'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {fmt(res.sacFirstPayment)}
              </span>
              <span className="pg-kpi-sub">Última: {fmt(res.sacLastPayment)}</span>
            </div>

            <div className="pg-kpi-card">
              <span className="pg-kpi-label">{locale === 'en' ? 'SAC vs Price savings' : locale === 'es' ? 'Ahorro SAC vs Price' : 'Economia SAC vs Price'}</span>
              <span className="pg-kpi-value" style={{ fontSize: '1.1rem' }}>
                {fmt(res.sacVsPriceSavings)}
              </span>
              <span className="pg-kpi-sub">Sem amortização extra</span>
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
                  ? 'Copy simulation'
                  : locale === 'es'
                    ? 'Copiar simulación'
                    : 'Copiar simulação'}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
