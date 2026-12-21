'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateBbqParty } from '@/lib/toolsMath'

export function BbqPartyCalculatorClient({ locale }: { locale: Locale }) {
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? 'US$' : 'R$'
  const [adults, setAdults] = useState(12)
  const [children, setChildren] = useState(3)
  const [durationHours, setDurationHours] = useState(4)
  const [beerDrinkers, setBeerDrinkers] = useState(8)
  const [meatPricePerKg, setMeatPricePerKg] = useState(55)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateBbqParty({
        adults,
        children,
        durationHours,
        beerDrinkers,
        meatPricePerKg,
      }),
    [adults, children, durationHours, beerDrinkers, meatPricePerKg],
  )

  const fmt = (v: number) => `${currency} ${formatDecimal(v, 2, locale)}`

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide BBQ Shopping List (${adults} adults, ${children} kids, ${durationHours}h):`,
        `- Total meat: ${formatDecimal(res.totalMeatKg, 1, locale)} kg (Beef ${res.beefKg} kg | Sausage ${res.sausageKg} kg | Chicken/Pork ${res.chickenPorkKg} kg)`,
        `- Charcoal: ${res.charcoalKg} kg (${res.charcoalBags3kg} × 3 kg bags) | Ice: ${res.iceKg} kg | Garlic bread: ${res.garlicBreadUnits} pcs`,
        `- Drinks: ${res.beerCans350ml} beer cans (${res.beerLiters} L) | Soda/Water: ${res.nonAlcLiters} L`,
        `- Est. meat cost: ${fmt(res.estimatedMeatCost)} (${fmt(res.estimatedCostPerAdult)}/adult)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Lista de Asado PratiGuide (${adults} adultos, ${children} niños, ${durationHours}h):`,
        `- Carne total: ${formatDecimal(res.totalMeatKg, 1, locale)} kg (Vacuna ${res.beefKg} kg | Chorizo ${res.sausageKg} kg | Pollo/Cerdo ${res.chickenPorkKg} kg)`,
        `- Carbón: ${res.charcoalKg} kg (${res.charcoalBags3kg} bolsas 3 kg) | Hielo: ${res.iceKg} kg | Pan: ${res.garlicBreadUnits} u.`,
        `- Bebidas: ${res.beerCans350ml} latas cerveza (${res.beerLiters} L) | Gaseosa/Agua: ${res.nonAlcLiters} L`,
        `- Costo est. carne: ${fmt(res.estimatedMeatCost)} (${fmt(res.estimatedCostPerAdult)}/adulto)`,
      ].join('\n')
    }
    return [
      `Lista de Churrasco PratiGuide (${adults} adultos, ${children} crianças, ${durationHours}h):`,
      `- Carnes (${formatDecimal(res.totalMeatKg, 1, locale)} kg): Bovina ${res.beefKg} kg | Linguiça ${res.sausageKg} kg | Frango/Suína ${res.chickenPorkKg} kg`,
      `- Carvão: ${res.charcoalKg} kg (${res.charcoalBags3kg} sacos de 3 kg) | Gelo: ${res.iceKg} kg | Pão de alho: ${res.garlicBreadUnits} un.`,
      `- Bebidas: ${res.beerCans350ml} latas cerveja 350 mL (${res.beerLiters} L) | Refri/Água: ${res.nonAlcLiters} L`,
      `- Rateio estimado de carnes: ${fmt(res.estimatedMeatCost)} (${fmt(res.estimatedCostPerAdult)} por adulto)`,
    ].join('\n')
  }, [adults, children, durationHours, res, locale])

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
          {locale === 'en' ? 'Guest count & duration' : locale === 'es' ? 'Invitados y duración' : 'Convidados e duração'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Calculate balanced meat cuts, charcoal, ice and drinks and copy the list straight to WhatsApp.'
            : locale === 'es'
              ? 'Calcule carnes, carbón, hielo y bebidas y copie la lista directo para WhatsApp.'
              : 'Calcule carnes, carvão, gelo, pão de alho e bebidas na medida certa e copie a lista pronta para o grupo do WhatsApp.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="bbq-ad" className="pg-control-label">
              {locale === 'en' ? 'Adults' : 'Adultos'}
            </label>
            <span className="pg-control-readout">{adults}</span>
          </div>
          <div className="pg-stepper-row">
            <input
              type="range"
              min={2}
              max={60}
              value={Math.min(60, adults)}
              onChange={(e) => {
                const v = Number(e.target.value)
                setAdults(v)
                if (beerDrinkers > v) setBeerDrinkers(v)
              }}
              className="pg-slider"
              aria-label="Adults"
            />
            <input
              id="bbq-ad"
              type="number"
              min={1}
              max={300}
              value={adults}
              onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
              className="pg-num-input"
            />
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="bbq-ch" className="pg-control-label">
              {locale === 'en' ? 'Children' : locale === 'es' ? 'Niños' : 'Crianças'}
            </label>
            <span className="pg-control-readout">{children}</span>
          </div>
          <input
            id="bbq-ch"
            type="number"
            min={0}
            max={200}
            value={children}
            onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
            className="pg-num-input"
          />
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="bbq-beer" className="pg-control-label">
              {locale === 'en' ? 'Adults drinking beer' : locale === 'es' ? 'Adultos que toman cerveza' : 'Adultos que bebem cerveja'}
            </label>
            <span className="pg-control-readout">{beerDrinkers}</span>
          </div>
          <input
            id="bbq-beer"
            type="number"
            min={0}
            max={adults}
            value={beerDrinkers}
            onChange={(e) => setBeerDrinkers(Math.min(adults, Math.max(0, Number(e.target.value) || 0)))}
            className="pg-num-input"
          />
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">{locale === 'en' ? 'Party duration' : locale === 'es' ? 'Duración' : 'Duração do churrasco'}</span>
          </div>
          <div className="pg-pill-grid">
            {[
              { h: 4, pt: 'Até 4 horas', en: 'Up to 4 hours', es: 'Hasta 4 horas' },
              { h: 6, pt: '6 horas ou mais (+25%)', en: '6+ hours (+25%)', es: '6+ horas (+25%)' },
            ].map((opt) => (
              <button
                key={opt.h}
                type="button"
                onClick={() => setDurationHours(opt.h)}
                className={durationHours === opt.h ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {opt[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <div className="pg-control-header">
            <label htmlFor="bbq-price" className="pg-control-label">
              {locale === 'en' ? `Avg. meat price (${currency}/kg)` : locale === 'es' ? `Precio medio carne (${currency}/kg)` : `Preço médio da carne (${currency}/kg)`}
            </label>
            <span className="pg-control-readout">{fmt(meatPricePerKg)}</span>
          </div>
          <input
            id="bbq-price"
            type="number"
            min={10}
            step={5}
            value={meatPricePerKg}
            onChange={(e) => setMeatPricePerKg(Math.max(10, Number(e.target.value) || 10))}
            className="pg-num-input"
          />
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Shopping list & split' : locale === 'es' ? 'Lista de compras' : 'Lista de compras e rateio'}
        </h2>
        <p className="pg-tool-card-sub">
          {res.totalPeople} {locale === 'en' ? 'total guests' : locale === 'es' ? 'invitados en total' : 'pessoas no total'} ({durationHours}h).
        </p>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">{locale === 'en' ? 'Total meat' : locale === 'es' ? 'Carne total' : 'Total de carnes'}</span>
            <span className="pg-kpi-value">{formatDecimal(res.totalMeatKg, 1, locale)} kg</span>
            <span className="pg-kpi-sub">
              Bov. {res.beefKg} | Ling. {res.sausageKg} | Out. {res.chickenPorkKg} kg
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Charcoal & ice' : locale === 'es' ? 'Carbón y hielo' : 'Carvão e gelo'}</span>
            <span className="pg-kpi-value">{res.charcoalBags3kg} × 3 kg</span>
            <span className="pg-kpi-sub">
              {res.iceKg} kg gelo | {res.garlicBreadUnits} pão de alho
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Drinks' : 'Bebidas'}</span>
            <span className="pg-kpi-value">{res.beerCans350ml} latas</span>
            <span className="pg-kpi-sub">
              {res.beerLiters} L cerv. | {res.nonAlcLiters} L refri/água
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Meat split / adult' : locale === 'es' ? 'Carne / adulto' : 'Rateio carnes / adulto'}</span>
            <span className="pg-kpi-value">{fmt(res.estimatedCostPerAdult)}</span>
            <span className="pg-kpi-sub">Total: {fmt(res.estimatedMeatCost)}</span>
          </div>
        </div>

        <div className="pg-actions-row">
          <button type="button" onClick={handleCopy} className="pg-btn-teal">
            {copied
              ? locale === 'en'
                ? 'List copied'
                : locale === 'es'
                  ? 'Lista copiada'
                  : 'Lista copiada para WhatsApp'
              : locale === 'en'
                ? 'Copy BBQ list'
                : locale === 'es'
                  ? 'Copiar lista'
                  : 'Copiar lista p/ WhatsApp'}
          </button>
        </div>
      </section>
    </div>
  )
}
