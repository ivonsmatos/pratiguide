'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import {
  buildRaidQueryString,
  buildRaidSummaryText,
  calculateRaid,
  formatDecimal,
  formatFaultTolerance,
  formatInvalidReason,
  formatSizeDisplay,
  parseRaidQueryParams,
  RAID_DEFAULT_DRIVES,
  RAID_DEFAULT_SIZE_TB,
  RAID_DRIVE_SIZE_PRESETS,
  RAID_MAX_DRIVES,
  RAID_MAX_SIZE_TB,
  RAID_MIN_DRIVES,
  RAID_MIN_SIZE_TB,
  RAID_UI_DICTIONARY,
} from '@/lib/raid'
import type { Locale } from '@/lib/site'

type Props = {
  locale: Locale
  initialDrives?: number
  initialSizeTB?: number
}

const AUX_COPY: Record<
  Locale,
  {
    sameSizeNote: string
    presetsLabel: string
    customSizeHint: string
    rawTotalLabel: string
    usableTbCol: string
    usableTibCol: string
    protectionTbCol: string
    efficiencyPctCol: string
    raid10Footnote: string
    tableCaption: string
    resultsRegionLabel: string
  }
> = {
  pt: {
    sameSizeNote: 'Nesta versão, todos os discos do arranjo têm o mesmo tamanho.',
    presetsLabel: 'Tamanhos comuns (TB)',
    customSizeHint: 'Aceita decimais (ex.: 7.5)',
    rawTotalLabel: 'Capacidade bruta total',
    usableTbCol: 'Capacidade útil (TB)',
    usableTibCol: 'Capacidade útil (TiB)',
    protectionTbCol: 'Proteção (TB)',
    efficiencyPctCol: 'Eficiência (%)',
    raid10Footnote:
      '* RAID 10 tolera 1 falha garantida; suporta até metade dos discos se cada falha ocorrer em pares espelhados diferentes.',
    tableCaption: 'Comparação de capacidade útil, proteção e tolerância a falhas por nível RAID',
    resultsRegionLabel: 'Resultados do cálculo NAS/RAID',
  },
  en: {
    sameSizeNote: 'All drives in the array share the same size in this version.',
    presetsLabel: 'Common drive sizes (TB)',
    customSizeHint: 'Accepts decimals (e.g. 7.5)',
    rawTotalLabel: 'Total raw capacity',
    usableTbCol: 'Usable capacity (TB)',
    usableTibCol: 'Usable capacity (TiB)',
    protectionTbCol: 'Protection (TB)',
    efficiencyPctCol: 'Efficiency (%)',
    raid10Footnote:
      '* RAID 10 tolerates 1 failure guaranteed; up to half the drives can fail only if each failure lands in a different mirror pair.',
    tableCaption: 'Comparison of usable capacity, protection space and fault tolerance by RAID level',
    resultsRegionLabel: 'NAS/RAID calculation results',
  },
  es: {
    sameSizeNote: 'En esta versión, todos los discos del arreglo tienen el mismo tamaño.',
    presetsLabel: 'Tamaños comunes (TB)',
    customSizeHint: 'Acepta decimales (ej.: 7.5)',
    rawTotalLabel: 'Capacidad bruta total',
    usableTbCol: 'Capacidad útil (TB)',
    usableTibCol: 'Capacidad útil (TiB)',
    protectionTbCol: 'Protección (TB)',
    efficiencyPctCol: 'Eficiencia (%)',
    raid10Footnote:
      '* RAID 10 tolera 1 falla garantizada; soporta hasta la mitad de los discos solo si cada falla ocurre en pares espejo distintos.',
    tableCaption: 'Comparación de capacidad útil, protección y tolerancia a fallas por nivel RAID',
    resultsRegionLabel: 'Resultados del cálculo NAS/RAID',
  },
}

export function NasRaidCalculatorClient({
  locale,
  initialDrives = RAID_DEFAULT_DRIVES,
  initialSizeTB = RAID_DEFAULT_SIZE_TB,
}: Props) {
  const dict = RAID_UI_DICTIONARY[locale]
  const aux = AUX_COPY[locale]

  const [drives, setDrives] = useState<number>(initialDrives)
  const [sizeTB, setSizeTB] = useState<number>(initialSizeTB)
  const [sizeInput, setSizeInput] = useState<string>(String(initialSizeTB))
  const [copied, setCopied] = useState<boolean>(false)
  const initializedRef = useRef(false)

  const drivesRangeId = useId()
  const drivesNumberId = useId()
  const sizeNumberId = useId()

  // Sync initial URL query params on client mount (covers static/cached renders too)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const parsed = parseRaidQueryParams(locale, new URLSearchParams(window.location.search))
    if (window.location.search) {
      setDrives(parsed.drives)
      setSizeTB(parsed.sizeTB)
      setSizeInput(String(parsed.sizeTB))
    }
    initializedRef.current = true
  }, [locale])

  // Update URL query params without reloading the page
  useEffect(() => {
    if (!initializedRef.current || typeof window === 'undefined') return
    const nextSearch = buildRaidQueryString(locale, drives, sizeTB)
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl)
    }
  }, [locale, drives, sizeTB])

  const results = useMemo(() => calculateRaid(drives, sizeTB), [drives, sizeTB])
  const rawTB = drives * sizeTB

  const handleDrivesChange = (nextValue: number) => {
    const clamped = Math.min(RAID_MAX_DRIVES, Math.max(RAID_MIN_DRIVES, Math.floor(nextValue)))
    if (clamped !== drives) {
      setDrives(clamped)
      trackEvent('nas-raid-drive-count-change', { locale, drives: clamped })
    }
  }

  const handleSizePreset = (preset: number) => {
    setSizeTB(preset)
    setSizeInput(String(preset))
  }

  const handleSizeInputChange = (raw: string) => {
    setSizeInput(raw)
    const normalized = raw.trim().replace(',', '.')
    if (/^\d+(\.\d+)?$/.test(normalized)) {
      const parsed = Number.parseFloat(normalized)
      if (Number.isFinite(parsed) && parsed >= RAID_MIN_SIZE_TB && parsed <= RAID_MAX_SIZE_TB) {
        setSizeTB(parsed)
      }
    }
  }

  const handleSizeInputBlur = () => {
    setSizeInput(String(sizeTB))
  }

  const handleCopySummary = async () => {
    const summary = buildRaidSummaryText(drives, sizeTB, results, locale)
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summary)
      } else {
        const ta = document.createElement('textarea')
        ta.value = summary
        ta.setAttribute('readonly', '')
        ta.style.position = 'absolute'
        ta.style.left = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopied(true)
      trackEvent('nas-raid-copy-summary', { locale })
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="raid-calc-card" aria-label="NAS/RAID">
      <div className="raid-calc-inputs">
        <div className="raid-field">
          <div className="raid-field-header">
            <label htmlFor={drivesNumberId} className="raid-label">
              {dict.drives}
            </label>
            <input
              id={drivesNumberId}
              type="number"
              min={RAID_MIN_DRIVES}
              max={RAID_MAX_DRIVES}
              step={1}
              value={drives}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10)
                if (Number.isFinite(parsed)) handleDrivesChange(parsed)
              }}
              className="raid-number-input"
              inputMode="numeric"
            />
          </div>
          <label htmlFor={drivesRangeId} className="sr-only">
            {dict.drives}
          </label>
          <input
            id={drivesRangeId}
            type="range"
            min={RAID_MIN_DRIVES}
            max={RAID_MAX_DRIVES}
            step={1}
            value={drives}
            onChange={(e) => handleDrivesChange(Number.parseInt(e.target.value, 10))}
            className="raid-range-input"
          />
          <div className="raid-range-scale" aria-hidden="true">
            <span>{RAID_MIN_DRIVES}</span>
            <span>4</span>
            <span>6</span>
            <span>8</span>
            <span>10</span>
            <span>{RAID_MAX_DRIVES}</span>
          </div>
        </div>

        <div className="raid-field">
          <div className="raid-field-header">
            <label htmlFor={sizeNumberId} className="raid-label">
              {dict.size}
            </label>
            <input
              id={sizeNumberId}
              type="number"
              min={RAID_MIN_SIZE_TB}
              max={RAID_MAX_SIZE_TB}
              step="any"
              value={sizeInput}
              onChange={(e) => handleSizeInputChange(e.target.value)}
              onBlur={handleSizeInputBlur}
              className="raid-number-input"
              inputMode="decimal"
            />
          </div>
          <p className="raid-hint">{aux.customSizeHint}</p>
          <div className="raid-presets" role="group" aria-label={aux.presetsLabel}>
            {RAID_DRIVE_SIZE_PRESETS.map((preset) => {
              const isActive = Math.abs(sizeTB - preset) < 1e-9
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSizePreset(preset)}
                  className={isActive ? 'raid-preset-btn is-active' : 'raid-preset-btn'}
                  aria-pressed={isActive}
                >
                  {preset} TB
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <p className="raid-same-size-note">{aux.sameSizeNote}</p>

      <div className="raid-toolbar">
        <div className="raid-raw-pill">
          <span>{aux.rawTotalLabel}:</span>{' '}
          <strong>
            {drives} × {formatSizeDisplay(sizeTB, locale)} TB = {formatDecimal(rawTB, 2, locale)} TB
          </strong>
        </div>
        <button type="button" onClick={handleCopySummary} className="nxp-btn-primary raid-copy-btn">
          {copied ? dict.copied : dict.copy}
        </button>
      </div>

      <div aria-live="polite" aria-label={aux.resultsRegionLabel} className="raid-results-region">
        <div className="raid-table-scroll">
          <table className="raid-table">
            <caption className="sr-only">{aux.tableCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{dict.level}</th>
                <th scope="col">{aux.usableTbCol}</th>
                <th scope="col">{aux.usableTibCol}</th>
                <th scope="col">{aux.protectionTbCol}</th>
                <th scope="col">{aux.efficiencyPctCol}</th>
                <th scope="col">{dict.faults}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row) => {
                if (!row.valid) {
                  const reasonText = row.reason ? formatInvalidReason(row.reason, locale) : ''
                  return (
                    <tr key={row.level} className="raid-row-disabled" aria-disabled="true">
                      <th scope="row">
                        <span className="raid-level-name">{row.level}</span>
                        <span className="raid-disabled-reason">{reasonText}</span>
                      </th>
                      <td colSpan={5} className="raid-disabled-cell">
                        -
                      </td>
                    </tr>
                  )
                }

                return (
                  <tr key={row.level}>
                    <th scope="row">
                      <span className="raid-level-name">{row.level}</span>
                    </th>
                    <td>
                      <strong>{formatDecimal(row.usableTB, 2, locale)} TB</strong>
                    </td>
                    <td>{formatDecimal(row.usableTiB, 2, locale)} TiB</td>
                    <td>{formatDecimal(row.protectionTB, 2, locale)} TB</td>
                    <td>{formatDecimal(row.efficiencyPct, 1, locale)}%</td>
                    <td>{formatFaultTolerance(row.faultTolerance, locale)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <p className="raid-footnote">{aux.raid10Footnote}</p>
      </div>

      <div className="raid-warning-box" role="note">
        <strong>{dict.warning}</strong>
      </div>
    </section>
  )
}
