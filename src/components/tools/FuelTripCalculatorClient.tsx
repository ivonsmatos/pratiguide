'use client'

import { useMemo, useState } from 'react'
import { formatDecimal } from '@/lib/raid'
import type { Locale } from '@/lib/site'
import { calculateFuelAndTrip } from '@/lib/toolsMath'

export function FuelTripCalculatorClient({ locale }: { locale: Locale }) {
  const currency = locale === 'en' ? 'US$' : locale === 'es' ? 'US$' : 'R$'
  const [ethanolPrice, setEthanolPrice] = useState(4.09)
  const [gasPrice, setGasPrice] = useState(6.19)
  const [ethanolKmL, setEthanolKmL] = useState(8.5)
  const [gasKmL, setGasKmL] = useState(12.0)
  const [distanceKm, setDistanceKm] = useState(320)
  const [tolls, setTolls] = useState(45)
  const [passengers, setPassengers] = useState(2)
  const [copied, setCopied] = useState(false)

  const res = useMemo(
    () =>
      calculateFuelAndTrip({
        ethanolPrice,
        gasPrice,
        ethanolKmPerL: ethanolKmL,
        gasKmPerL: gasKmL,
        distanceKm,
        tolls,
        passengers,
      }),
    [ethanolPrice, gasPrice, ethanolKmL, gasKmL, distanceKm, tolls, passengers],
  )

  const fmt = (v: number) => `${currency} ${formatDecimal(v, 2, locale)}`
  const winnerLabel =
    res.winner === 'ethanol'
      ? locale === 'en'
        ? 'Ethanol wins'
        : locale === 'es'
          ? 'Conviene Etanol'
          : 'Álcool (Etanol) compensa'
      : locale === 'en'
        ? 'Gasoline wins'
        : locale === 'es'
          ? 'Conviene Gasolina'
          : 'Gasolina compensa'

  const summaryText = useMemo(() => {
    if (locale === 'en') {
      return [
        `PratiGuide Fuel & Trip Cost (${distanceKm} km, ${passengers} passenger(s)):`,
        `- Best fuel: ${winnerLabel} (ratio ${res.priceRatioPct}% vs ${res.efficiencyRatioPct}% efficiency)`,
        `- Total trip cost (fuel + tolls): ${fmt(res.totalTripCost)} (${fmt(res.costPerPassenger)}/person)`,
      ].join('\n')
    }
    if (locale === 'es') {
      return [
        `Cálculo de Combustible y Viaje PratiGuide (${distanceKm} km, ${passengers} pasajero(s)):`,
        `- Mejor combustible: ${winnerLabel} (relación ${res.priceRatioPct}% vs ${res.efficiencyRatioPct}%)`,
        `- Costo total del viaje (combustible + peajes): ${fmt(res.totalTripCost)} (${fmt(res.costPerPassenger)}/persona)`,
      ].join('\n')
    }
    return [
      `Resumo Combustível e Viagem PratiGuide (${distanceKm} km, ${passengers} pessoa(s)):`,
      `- Melhor abastecimento: ${winnerLabel} (preço ${res.priceRatioPct}% vs rendimento ${res.efficiencyRatioPct}%)`,
      `- Custo total da viagem (combustível + pedágios): ${fmt(res.totalTripCost)} (${fmt(res.costPerPassenger)} por pessoa)`,
    ].join('\n')
  }, [distanceKm, passengers, winnerLabel, res, locale])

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
          {locale === 'en' ? 'Fuel prices, km/L & trip' : locale === 'es' ? 'Precios, consumo y viaje' : 'Preços na bomba, consumo e viagem'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Instead of relying only on the generic 70% rule, compare your car real km/L on each fuel plus total trip cost.'
            : locale === 'es'
              ? 'Compare el rendimiento real km/L de su vehículo con cada combustible y divida el costo total del viaje.'
              : 'Em vez de depender só da regra genérica dos 70%, compare o consumo real do seu carro no etanol e na gasolina e divida o custo da viagem.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ft-eth" className="pg-control-label">
              {locale === 'en' ? `Ethanol price (${currency}/L) & km/L` : locale === 'es' ? `Etanol (${currency}/L) y km/L` : `Álcool (${currency}/L) e consumo (km/L)`}
            </label>
          </div>
          <div className="pg-stepper-row">
            <input
              id="ft-eth"
              type="number"
              min={0.5}
              step={0.05}
              value={ethanolPrice}
              onChange={(e) => setEthanolPrice(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="pg-num-input"
            />
            <input
              type="number"
              min={1}
              step={0.5}
              value={ethanolKmL}
              onChange={(e) => setEthanolKmL(Math.max(1, Number(e.target.value) || 1))}
              className="pg-num-input"
              aria-label="Ethanol km/L"
            />
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ft-gas" className="pg-control-label">
              {locale === 'en' ? `Gasoline price (${currency}/L) & km/L` : locale === 'es' ? `Gasolina (${currency}/L) y km/L` : `Gasolina (${currency}/L) e consumo (km/L)`}
            </label>
          </div>
          <div className="pg-stepper-row">
            <input
              id="ft-gas"
              type="number"
              min={0.5}
              step={0.05}
              value={gasPrice}
              onChange={(e) => setGasPrice(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="pg-num-input"
            />
            <input
              type="number"
              min={1}
              step={0.5}
              value={gasKmL}
              onChange={(e) => setGasKmL(Math.max(1, Number(e.target.value) || 1))}
              className="pg-num-input"
              aria-label="Gasoline km/L"
            />
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <label htmlFor="ft-dist" className="pg-control-label">
              {locale === 'en' ? 'Trip distance (km, round-trip)' : locale === 'es' ? 'Distancia total (km)' : 'Distância total da viagem (km)'}
            </label>
            <span className="pg-control-readout">{distanceKm} km</span>
          </div>
          <input
            id="ft-dist"
            type="number"
            min={1}
            step={10}
            value={distanceKm}
            onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value) || 1))}
            className="pg-num-input"
            style={{ width: '100%' }}
          />
        </div>

        <div className="pg-control-block" style={{ marginBottom: 0 }}>
          <div className="pg-control-header">
            <label htmlFor="ft-tolls" className="pg-control-label">
              {locale === 'en' ? `Tolls (${currency}) & passengers` : locale === 'es' ? `Peajes (${currency}) y pasajeros` : `Pedágios (${currency}) e nº de pessoas`}
            </label>
          </div>
          <div className="pg-stepper-row">
            <input
              id="ft-tolls"
              type="number"
              min={0}
              step={5}
              value={tolls}
              onChange={(e) => setTolls(Math.max(0, Number(e.target.value) || 0))}
              className="pg-num-input"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={passengers}
              onChange={(e) => setPassengers(Math.max(1, Number(e.target.value) || 1))}
              className="pg-num-input"
              aria-label="Passengers"
            />
          </div>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Best fuel & trip cost' : locale === 'es' ? 'Resultado y costo del viaje' : 'Veredito e custo da viagem'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? `Ethanol/Gas price ratio: ${res.priceRatioPct}% vs your car real efficiency ratio: ${res.efficiencyRatioPct}%.`
            : locale === 'es'
              ? `Relación de precio: ${res.priceRatioPct}% vs rendimiento real de su auto: ${res.efficiencyRatioPct}%.`
              : `Relação de preço na bomba: ${res.priceRatioPct}% (seu carro rende ${res.efficiencyRatioPct}% no etanol em relação à gasolina).`}
        </p>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">{locale === 'en' ? 'Best choice' : locale === 'es' ? 'Mejor opción' : 'O que compensa'}</span>
            <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
              {winnerLabel}
            </span>
            <span className="pg-kpi-sub">
              {locale === 'en' ? `Saves ${fmt(res.savingsOnTrip)} on trip` : locale === 'es' ? `Ahorra ${fmt(res.savingsOnTrip)}` : `Economia de ${fmt(res.savingsOnTrip)} na viagem`}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Total trip cost' : locale === 'es' ? 'Costo total' : 'Custo total (c/ pedágio)'}</span>
            <span className="pg-kpi-value">{fmt(res.totalTripCost)}</span>
            <span className="pg-kpi-sub">
              {fmt(res.costPerPassenger)} / {locale === 'en' ? 'person' : 'pessoa'}
            </span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Ethanol cost/km' : locale === 'es' ? 'Etanol / km' : 'Custo/km no Álcool'}</span>
            <span className="pg-kpi-value">{fmt(res.costPerKmEth)}</span>
            <span className="pg-kpi-sub">{formatDecimal(res.litersEth, 1, locale)} L na viagem</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Gasoline cost/km' : locale === 'es' ? 'Gasolina / km' : 'Custo/km na Gasolina'}</span>
            <span className="pg-kpi-value">{fmt(res.costPerKmGas)}</span>
            <span className="pg-kpi-sub">{formatDecimal(res.litersGas, 1, locale)} L na viagem</span>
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
                ? 'Copy trip split'
                : locale === 'es'
                  ? 'Copiar resumen'
                  : 'Copiar rateio da viagem'}
          </button>
        </div>
      </section>
    </div>
  )
}
