'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateHourlyRate } from '@/lib/toolsMath'

export function HourlyRateCalculatorClient({ locale }: { locale: Locale }) {
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? 'US$' : 'R$'
  const [monthlyGross, setMonthlyGross] = useState(5500)
  const [monthlyBenefits, setMonthlyBenefits] = useState(900)
  const [hoursPerWeek, setHoursPerWeek] = useState(40)
  const [commuteHoursPerWeek, setCommuteHoursPerWeek] = useState(5)
  const [includeExtras, setIncludeExtras] = useState(true)
  const [taxPct, setTaxPct] = useState(10)
  const [fixedCosts, setFixedCosts] = useState(400)
  const [nonBillablePct, setNonBillablePct] = useState(20)
  const [vacationWeeks, setVacationWeeks] = useState(4)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateHourlyRate({
        monthlyGross,
        monthlyBenefits,
        hoursPerWeek,
        commuteHoursPerWeek,
        includeThirteenthAndVacation: includeExtras,
        freelanceTaxPct: taxPct,
        freelanceFixedCosts: fixedCosts,
        nonBillablePct,
        vacationWeeksPerYear: vacationWeeks,
      }),
    [
      monthlyGross,
      monthlyBenefits,
      hoursPerWeek,
      commuteHoursPerWeek,
      includeExtras,
      taxPct,
      fixedCosts,
      nonBillablePct,
      vacationWeeks,
    ],
  )

  const fmt = (v: number) => `${currency} ${formatDecimal(v, 2, locale)}`

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Hourly Rate & Contractor Comparison (${fmt(monthlyGross)}/mo + ${fmt(monthlyBenefits)} benefits, ${hoursPerWeek}h/week):`,
        `- Effective employee hourly package: ${fmt(res.cltHourlyRealPackage)}/h (with commute: ${fmt(res.cltHourlyWithCommute)}/h)`,
        `- Monthly contractor revenue to match: ${fmt(res.pjMonthlyRevenueNeeded)}/mo`,
        `- Minimum freelance hourly rate (${nonBillablePct}% non-billable, ${taxPct}% tax): ${fmt(res.freelanceHourlyMinimum)}/h (daily: ${fmt(res.freelanceDailyRate)})`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de Valor Hora PratiGuide (${fmt(monthlyGross)}/mes + ${fmt(monthlyBenefits)} beneficios, ${hoursPerWeek}h/semana):`,
        `- Hora real paquete empleado: ${fmt(res.cltHourlyRealPackage)}/h (con traslado: ${fmt(res.cltHourlyWithCommute)}/h)`,
        `- Facturación mensual independiente equivalente: ${fmt(res.pjMonthlyRevenueNeeded)}/mes`,
        `- Tarifa mínima freelance (${nonBillablePct}% no facturable, ${taxPct}% impuestos): ${fmt(res.freelanceHourlyMinimum)}/h (diaria: ${fmt(res.freelanceDailyRate)})`,
      ].join('\n')
    }
    return [
      `Resumo Valor da Hora PratiGuide (CLT ${fmt(monthlyGross)} + ${fmt(monthlyBenefits)} benefícios, ${hoursPerWeek}h/sem):`,
      `- Hora real no pacote CLT: ${fmt(res.cltHourlyRealPackage)}/h (com deslocamento: ${fmt(res.cltHourlyWithCommute)}/h)`,
      `- Faturamento PJ mensal para empatar: ${fmt(res.pjMonthlyRevenueNeeded)}/mês`,
      `- Hora mínima Freelance (${nonBillablePct}% não faturável, ${taxPct}% imposto): ${fmt(res.freelanceHourlyMinimum)}/h (diária: ${fmt(res.freelanceDailyRate)})`,
    ].join('\n')
  }, [monthlyGross, monthlyBenefits, hoursPerWeek, nonBillablePct, taxPct, res, locale])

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
          {locale === 'en' ? 'Salary, hours & freelance costs' : locale === 'es' ? 'Salario, horas y costos freelance' : 'Salário, jornada e custos PJ/Freelance'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Compare your true employee hourly rate against what you must charge as a contractor or freelancer to break even.'
            : locale === 'es'
              ? 'Compare su hora real como empleado frente a lo que debe cobrar como independiente para igualar ingresos.'
              : 'Descubra quanto vale sua hora real no CLT (incluindo 13º, férias, FGTS e benefícios) e quanto cobrar como PJ ou freelancer.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="hr-gross" className="pg-control-label">
              {locale === 'en' ? `Monthly gross salary (${currency})` : locale === 'es' ? `Salario bruto mensual (${currency})` : `Salário bruto mensal CLT / Meta (${currency})`}
            </label>
            <span className="pg-control-readout">{fmt(monthlyGross)}</span>
          </div>
          <input
            id="hr-gross"
            type="number"
            min={500}
            step={100}
            value={monthlyGross}
            onChange={(e) => setMonthlyGross(Math.max(100, Number(e.target.value) || 100))}
            className="pg-num-input"
            style={{ width: '100%' }}
          />
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="hr-ben" className="pg-control-label">
              {locale === 'en' ? `Monthly benefits (health, meal) (${currency})` : locale === 'es' ? `Beneficios mensuales (${currency})` : `Benefícios mensais (VR, VA, saúde) (${currency})`}
            </label>
            <span className="pg-control-readout">{fmt(monthlyBenefits)}</span>
          </div>
          <input
            id="hr-ben"
            type="number"
            min={0}
            step={50}
            value={monthlyBenefits}
            onChange={(e) => setMonthlyBenefits(Math.max(0, Number(e.target.value) || 0))}
            className="pg-num-input"
            style={{ width: '100%' }}
          />
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">{locale === 'en' ? 'Weekly hours' : locale === 'es' ? 'Horas semanales' : 'Jornada semanal'}</span>
            <span className="pg-control-readout">{hoursPerWeek} h/sem</span>
          </div>
          <div className="pg-pill-grid">
            {[20, 30, 40, 44].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHoursPerWeek(h)}
                className={hoursPerWeek === h ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {h} h
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="hr-commute" className="pg-control-label">
              {locale === 'en' ? 'Commute (hours/week)' : locale === 'es' ? 'Traslado (horas/semana)' : 'Deslocamento (horas/semana)'}
            </label>
            <span className="pg-control-readout">{commuteHoursPerWeek} h</span>
          </div>
          <input
            id="hr-commute"
            type="number"
            min={0}
            max={30}
            value={commuteHoursPerWeek}
            onChange={(e) => setCommuteHoursPerWeek(Math.max(0, Number(e.target.value) || 0))}
            className="pg-num-input"
          />
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="hr-tax" className="pg-control-label">
              {locale === 'en' ? 'Contractor tax (%) & fixed costs' : locale === 'es' ? 'Impuesto (%) y costos fijos' : 'Imposto PJ (%) e custos fixos (contador/softwares)'}
            </label>
            <span className="pg-control-readout">{taxPct}%</span>
          </div>
          <div className="pg-stepper-row">
            <input
              id="hr-tax"
              type="number"
              min={0}
              max={50}
              value={taxPct}
              onChange={(e) => setTaxPct(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
            />
            <input
              type="number"
              min={0}
              step={50}
              value={fixedCosts}
              onChange={(e) => setFixedCosts(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
              aria-label="Fixed costs"
            />
          </div>
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'Non-billable freelance time (sales, admin)' : locale === 'es' ? 'Tiempo no facturable (ventas/admin)' : 'Tempo não faturável (orçamentos, admin)'}
            </span>
            <span className="pg-control-readout">{nonBillablePct}%</span>
          </div>
          <div className="pg-pill-grid">
            {[0, 15, 20, 30].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setNonBillablePct(p)}
                className={nonBillablePct === p ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {p}%
              </button>
            ))}
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, fontSize: '0.88rem' }}>
            <input type="checkbox" checked={includeExtras} onChange={(e) => setIncludeExtras(e.target.checked)} />
            {locale === 'en'
              ? 'Include 13th salary, vacation bonus & statutory savings'
              : locale === 'es'
                ? 'Incluir aguinaldo, vacaciones y aportes legales'
                : 'Incluir 13º, 1/3 de férias e FGTS (8%) na comparação CLT'}
          </label>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Hourly rate breakdown' : locale === 'es' ? 'Resultado comparativo' : 'Resultado: CLT × PJ × Freelance'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? `Based on ${52 - vacationWeeks} working weeks/year and ~${res.billableHoursMonth} billable hours/month.`
            : locale === 'es'
              ? `Basado en ${52 - vacationWeeks} semanas laborables/año y ~${res.billableHoursMonth} horas facturables/mes.`
              : `Considerando ${52 - vacationWeeks} semanas úteis/ano (com ${vacationWeeks} sem. de férias) e ~${res.billableHoursMonth} h faturáveis/mês.`}
        </p>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Min. freelance hourly rate' : locale === 'es' ? 'Tarifa mínima freelance' : 'Hora mínima Freelance'}
            </span>
            <span className="pg-kpi-value">{fmt(res.freelanceHourlyMinimum)}</span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? `Daily: ${fmt(res.freelanceDailyRate)}` : locale === 'es' ? `Diaria: ${fmt(res.freelanceDailyRate)}` : `Diária: ${fmt(res.freelanceDailyRate)}`}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'PJ / Contract monthly target' : locale === 'es' ? 'Facturación mensual equiv.' : 'PJ mensal para empatar'}
            </span>
            <span className="pg-kpi-value">{fmt(res.pjMonthlyRevenueNeeded)}</span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? 'Before taxes & fixed costs' : locale === 'es' ? 'Antes de impuestos/costos' : 'Faturamento bruto/mês'}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'True employee hourly' : locale === 'es' ? 'Hora real empleado' : 'Hora real no CLT'}
            </span>
            <span className="pg-kpi-value">{fmt(res.cltHourlyRealPackage)}</span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? `Nominal: ${fmt(res.cltHourlyNominal)}/h` : `Nominal: ${fmt(res.cltHourlyNominal)}/h`}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? 'Hourly incl. commute' : locale === 'es' ? 'Hora con traslado' : 'Hora real c/ deslocamento'}
            </span>
            <span className="pg-kpi-value">{fmt(res.cltHourlyWithCommute)}</span>
            <span className="pg-kpi-sub">
              +{commuteHoursPerWeek} h/sem {locale === 'en' ? 'commuting' : locale === 'es' ? 'viajando' : 'no trânsito'}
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
                ? 'Copy comparison'
                : locale === 'es'
                  ? 'Copiar comparativa'
                  : 'Copiar comparativo'}
          </button>
        </div>
      </section>
    </div>
  )
}
