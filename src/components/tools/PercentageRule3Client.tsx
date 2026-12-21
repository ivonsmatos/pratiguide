'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculatePercentages } from '@/lib/toolsMath'

export function PercentageRule3Client({ locale }: { locale: Locale }) {
  const [pctOfValPct, setPctOfValPct] = useState(15)
  const [pctOfValBase, setPctOfValBase] = useState(250)
  const [partVal, setPartVal] = useState(45)
  const [wholeVal, setWholeVal] = useState(180)
  const [basePrice, setBasePrice] = useState(320)
  const [discountPct, setDiscountPct] = useState(20)
  const [ruleA, setRuleA] = useState(4)
  const [ruleB, setRuleB] = useState(120)
  const [ruleC, setRuleC] = useState(7)

  const res = useMemo(
    () =>
      calculatePercentages({
        pctOfValPct,
        pctOfValBase,
        partVal,
        wholeVal,
        basePrice,
        discountPct,
        ruleA,
        ruleB,
        ruleC,
      }),
    [pctOfValPct, pctOfValBase, partVal, wholeVal, basePrice, discountPct, ruleA, ruleB, ruleC],
  )

  return (
    <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? '1. What is X% of Y?' : locale === 'es' ? '1. ¿Cuánto es X% de Y?' : '1. Quanto é X% de Y?'}
        </h2>
        <div className="pg-stepper-row" style={{ marginBottom: 14 }}>
          <input
            type="number"
            value={pctOfValPct}
            onChange={(e) => setPctOfValPct(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="X%"
          />
          <span>% {locale === 'en' ? 'of' : 'de'}</span>
          <input
            type="number"
            value={pctOfValBase}
            onChange={(e) => setPctOfValBase(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="Y"
          />
        </div>
        <div className="pg-kpi-card is-highlight">
          <span className="pg-kpi-label">{locale === 'en' ? 'Result' : 'Resultado'}</span>
          <span className="pg-kpi-value">{formatDecimal(res.pctOfResult, 2, locale)}</span>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? '2. X is what % of Y?' : locale === 'es' ? '2. ¿Qué % de Y es X?' : '2. X é quantos % de Y?'}
        </h2>
        <div className="pg-stepper-row" style={{ marginBottom: 14 }}>
          <input
            type="number"
            value={partVal}
            onChange={(e) => setPartVal(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="Part"
          />
          <span>{locale === 'en' ? 'out of' : 'de'}</span>
          <input
            type="number"
            value={wholeVal}
            onChange={(e) => setWholeVal(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="Whole"
          />
        </div>
        <div className="pg-kpi-card is-highlight">
          <span className="pg-kpi-label">{locale === 'en' ? 'Percentage' : locale === 'es' ? 'Porcentaje' : 'Porcentagem'}</span>
          <span className="pg-kpi-value">{formatDecimal(res.whatPctResult, 2, locale)}%</span>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? '3. Discount / Increase' : locale === 'es' ? '3. Descuento / Aumento' : '3. Desconto e Aumento'}
        </h2>
        <div className="pg-stepper-row" style={{ marginBottom: 14 }}>
          <input
            type="number"
            value={basePrice}
            onChange={(e) => setBasePrice(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="Base price"
          />
          <span>±</span>
          <input
            type="number"
            value={discountPct}
            onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
            className="pg-num-input"
            aria-label="Percent"
          />
          <span>%</span>
        </div>
        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">
              {locale === 'en' ? `With -${discountPct}%` : locale === 'es' ? `Con -${discountPct}%` : `Com -${discountPct}% (desconto)`}
            </span>
            <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
              {formatDecimal(res.priceAfterDiscount, 2, locale)}
            </span>
          </div>
          <div className="pg-kpi-card">
            <span className="pg-kpi-label">
              {locale === 'en' ? `With +${discountPct}%` : locale === 'es' ? `Con +${discountPct}%` : `Com +${discountPct}% (aumento)`}
            </span>
            <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
              {formatDecimal(res.priceAfterIncrease, 2, locale)}
            </span>
          </div>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? '4. Rule of Three (A -> B, C -> X)' : locale === 'es' ? '4. Regla de Tres (A -> B, C -> X)' : '4. Regra de Três Simples'}
        </h2>
        <div style={{ display: 'grid', gap: 10, marginBottom: 14 }}>
          <div className="pg-stepper-row">
            <input
              type="number"
              value={ruleA}
              onChange={(e) => setRuleA(Number(e.target.value) || 0)}
              className="pg-num-input"
              aria-label="A"
            />
            <span>→</span>
            <input
              type="number"
              value={ruleB}
              onChange={(e) => setRuleB(Number(e.target.value) || 0)}
              className="pg-num-input"
              aria-label="B"
            />
          </div>
          <div className="pg-stepper-row">
            <input
              type="number"
              value={ruleC}
              onChange={(e) => setRuleC(Number(e.target.value) || 0)}
              className="pg-num-input"
              aria-label="C"
            />
            <span>→</span>
            <strong style={{ fontSize: '1.05rem', color: 'var(--pg-tool-teal-dark, #0f766e)' }}>X</strong>
          </div>
        </div>
        <div className="pg-kpi-card is-highlight">
          <span className="pg-kpi-label">X = (B × C) ÷ A</span>
          <span className="pg-kpi-value">{formatDecimal(res.ruleOfThreeX, 2, locale)}</span>
        </div>
      </section>
    </div>
  )
}
