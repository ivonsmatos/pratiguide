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
  type RaidLevelId,
  type RaidLevelResult,
} from '@/lib/raid'
import type { Locale } from '@/lib/site'

type Props = {
  locale: Locale
  initialDrives?: number
  initialSizeTB?: number
}

type LevelEditorial = {
  tagline: string
  verdict: string
  detail: string
}

const LEVEL_COPY: Record<Locale, Record<RaidLevelId, LevelEditorial>> = {
  pt: {
    'RAID 0': {
      tagline: 'Velocidade máxima, zero proteção',
      verdict: 'Todo o espaço vira área útil, mas qualquer falha apaga o volume inteiro.',
      detail:
        'O RAID 0 soma todos os discos sem paridade nem espelho. Serve apenas para cache descartável ou arquivos temporários que podem ser perdidos sem dor.',
    },
    'RAID 1': {
      tagline: 'Espelho simples e seguro para 2 discos',
      verdict: 'Cópia idêntica em todos os discos, com recuperação rápida e sem cálculo de paridade.',
      detail:
        'Com 2 discos você aproveita 50% do espaço bruto e tolera 1 falha. Com mais discos o espelho total protege mais, porém desperdiça muito espaço útil.',
    },
    'RAID 5': {
      tagline: 'O equilíbrio mais comum em NAS',
      verdict: 'Um disco vai para proteção, o resto vira espaço útil com boa eficiência.',
      detail:
        'Excelente para bibliotecas de fotos, mídia e arquivos gerais. Em discos de 8 TB ou maiores, a reconstrução após uma falha leva horas de leitura intensa.',
    },
    'RAID 6': {
      tagline: 'Dupla proteção para discos grandes',
      verdict: 'Dois discos dedicados à paridade protegem o volume mesmo durante uma reconstrução longa.',
      detail:
        'Recomendado para NAS com 4 a 12 discos grandes (8 TB+), onde o risco de um segundo disco falhar durante o rebuild do primeiro é real.',
    },
    'RAID 10': {
      tagline: 'Desempenho e reconstrução rápida',
      verdict: 'Combina espelhos em pares com distribuição de dados, usando metade da capacidade bruta.',
      detail:
        'Ideal para máquinas virtuais, bancos de dados e uso intenso. Tolera 1 falha garantida (e até metade dos discos se caírem em pares distintos).',
    },
  },
  en: {
    'RAID 0': {
      tagline: 'Maximum speed, zero protection',
      verdict: 'Every terabyte is usable, but a single drive failure wipes the entire array.',
      detail:
        'RAID 0 stripes data across drives with no redundancy. Only use it for scratch space or disposable caches you can afford to lose.',
    },
    'RAID 1': {
      tagline: 'Simple mirror for 2-bay NAS setups',
      verdict: 'Full mirror across all drives with fast, straightforward recovery.',
      detail:
        'With 2 drives you get 50% efficiency and tolerate 1 failure. Adding more drives increases mirror copies but lowers usable space efficiency.',
    },
    'RAID 5': {
      tagline: 'Most common balance for home NAS',
      verdict: 'One drive goes to parity, and the rest becomes usable storage.',
      detail:
        'Great for media libraries, photos and general shares. On 8 TB+ drives, rebuilding after a failure takes hours of sustained reads.',
    },
    'RAID 6': {
      tagline: 'Dual parity for large drives',
      verdict: 'Two drives dedicated to parity keep the volume safe during long rebuilds.',
      detail:
        'Recommended for 4 to 12 large drives (8 TB+) where a second failure during recovery is a realistic risk.',
    },
    'RAID 10': {
      tagline: 'Fast random I/O and quick rebuilds',
      verdict: 'Striped mirrors deliver strong performance and fast recovery at 50% capacity.',
      detail:
        'Best for virtual machines, databases and heavy writes. Tolerates 1 failure guaranteed (up to half the drives if in distinct mirror pairs).',
    },
  },
  es: {
    'RAID 0': {
      tagline: 'Velocidad máxima, cero protección',
      verdict: 'Todo el espacio es útil, pero la falla de un solo disco borra todo el volumen.',
      detail:
        'RAID 0 reparte datos sin paridad ni espejo. Úselo solo para caché temporal o archivos descartables.',
    },
    'RAID 1': {
      tagline: 'Espejo simple para NAS de 2 bahías',
      verdict: 'Copia exacta en todos los discos con recuperación rápida y directa.',
      detail:
        'Con 2 discos aprovecha el 50% del espacio y tolera 1 falla. Con más discos aumenta las copias espejo pero reduce la eficiencia.',
    },
    'RAID 5': {
      tagline: 'El equilibrio más común en NAS',
      verdict: 'Un disco se destina a paridad y el resto queda como espacio útil.',
      detail:
        'Muy bueno para fotos, multimedia y archivos generales. En discos de 8 TB o más, reconstruir tras una falla toma varias horas de lectura.',
    },
    'RAID 6': {
      tagline: 'Doble protección para discos grandes',
      verdict: 'Dos discos de paridad protegen el volumen incluso durante una reconstrucción larga.',
      detail:
        'Recomendado para arreglos de 4 a 12 discos grandes (8 TB+) para reducir el riesgo si falla un segundo disco durante el rebuild.',
    },
    'RAID 10': {
      tagline: 'Rendimiento y reconstrucción rápida',
      verdict: 'Combina pares espejo con distribución usando la mitad de la capacidad bruta.',
      detail:
        'Ideal para máquinas virtuales y bases de datos. Tolera 1 falla garantizada (hasta la mitad de los discos si ocurren en pares distintos).',
    },
  },
}

const UI_TEXT: Record<
  Locale,
  {
    configTitle: string
    sameSizeNote: string
    driveWord: (n: number) => string
    rawCaption: (n: number, s: string, raw: string) => string
    customLabel: string
    rawBoxTitle: string
    rawBoxSub: string
    compareTitle: string
    usableLegend: string
    protectionLegend: string
    selectedBadge: string
    unavailableBadge: string
    usableUnit: string
    tibSuffix: string
    zeroFaultsWarn: string
    howToReadTitle: string
    glossaryEfficiency: string
    glossaryProtection: string
    summaryTitle: string
    summarySub: string
    selectedMarker: string
    warningTitle: string
    warningScenarios: Array<{ title: string; body: string }>
    warningFooter: string
    tableHeading: string
    tableCaption: string
    usableTbCol: string
    usableTibCol: string
    protectionTbCol: string
    efficiencyPctCol: string
    raid10Footnote: string
    decreaseDrives: string
    increaseDrives: string
  }
> = {
  pt: {
    configTitle: 'Sua configuração',
    sameSizeNote: 'Nesta versão, todos os discos do arranjo têm o mesmo tamanho.',
    driveWord: (n) => `${n} ${n === 1 ? 'disco' : 'discos'}`,
    rawCaption: (n, s, raw) => `${n} × ${s} TB = ${raw} TB brutos antes de qualquer proteção.`,
    customLabel: 'Outro tamanho:',
    rawBoxTitle: 'Capacidade bruta',
    rawBoxSub: 'soma de todos os discos',
    compareTitle: 'Comparativo por nível de RAID',
    usableLegend: 'Espaço útil',
    protectionLegend: 'Proteção',
    selectedBadge: 'Selecionado',
    unavailableBadge: 'Indisponível',
    usableUnit: 'TB úteis',
    tibSuffix: 'como o sistema mostra',
    zeroFaultsWarn: '0 (uma falha perde tudo)',
    howToReadTitle: 'Como ler esse resultado',
    glossaryEfficiency: 'Eficiência: porcentagem da capacidade bruta que sobra livre para seus arquivos.',
    glossaryProtection: 'Proteção: espaço reservado para paridade ou espelhamento em caso de falha física.',
    summaryTitle: 'Resumo para guardar ou compartilhar',
    summarySub: 'Texto pronto para anotar na cotação dos discos ou enviar no grupo.',
    selectedMarker: '<- selecionado',
    warningTitle: 'RAID não é backup',
    warningScenarios: [
      {
        title: 'Você apagou um arquivo',
        body: 'O RAID replica a exclusão na hora em todos os discos do volume.',
      },
      {
        title: 'Ransomware ou vírus',
        body: 'Arquivos criptografados por malware são gravados assim em todo o arranjo.',
      },
      {
        title: 'Roubo, fogo ou surto elétrico',
        body: 'Se o NAS inteiro for perdido, todos os discos vão embora juntos.',
      },
    ],
    warningFooter:
      'Use o RAID para manter o NAS no ar e combine com a regra de backup 3-2-1: 3 cópias, em 2 mídias diferentes, com 1 cópia fora de casa.',
    tableHeading: 'Tabela completa de comparação',
    tableCaption: 'Tabela comparativa de capacidade útil, proteção e tolerância a falhas por nível RAID',
    usableTbCol: 'Capacidade útil (TB)',
    usableTibCol: 'Capacidade útil (TiB)',
    protectionTbCol: 'Proteção (TB)',
    efficiencyPctCol: 'Eficiência (%)',
    raid10Footnote:
      '* RAID 10 tolera 1 falha garantida; suporta até metade dos discos se cada falha ocorrer em pares espelhados diferentes.',
    decreaseDrives: 'Diminuir quantidade de discos',
    increaseDrives: 'Aumentar quantidade de discos',
  },
  en: {
    configTitle: 'Your configuration',
    sameSizeNote: 'All drives in the array share the same size in this version.',
    driveWord: (n) => `${n} ${n === 1 ? 'drive' : 'drives'}`,
    rawCaption: (n, s, raw) => `${n} × ${s} TB = ${raw} TB raw before redundancy overhead.`,
    customLabel: 'Custom size:',
    rawBoxTitle: 'Raw capacity',
    rawBoxSub: 'sum of all drives',
    compareTitle: 'Comparison by RAID level',
    usableLegend: 'Usable space',
    protectionLegend: 'Protection',
    selectedBadge: 'Selected',
    unavailableBadge: 'Unavailable',
    usableUnit: 'TB usable',
    tibSuffix: 'as shown by your OS',
    zeroFaultsWarn: '0 (one failure loses all)',
    howToReadTitle: 'How to read this result',
    glossaryEfficiency: 'Efficiency: share of total raw capacity left available for your files.',
    glossaryProtection: 'Protection: capacity reserved for parity or mirroring against drive failure.',
    summaryTitle: 'Summary to save or share',
    summarySub: 'Plain text ready for drive shopping notes or sharing with your team.',
    selectedMarker: '<- selected',
    warningTitle: 'RAID is not a backup',
    warningScenarios: [
      {
        title: 'Accidental deletion',
        body: 'RAID mirrors deletions immediately across every drive in the volume.',
      },
      {
        title: 'Ransomware or malware',
        body: 'Encrypted or corrupted files are written across the whole array.',
      },
      {
        title: 'Theft, fire or power surge',
        body: 'If the NAS chassis is damaged or stolen, every drive goes with it.',
      },
    ],
    warningFooter:
      'Use RAID for uptime and pair it with the 3-2-1 backup rule: 3 copies, on 2 different media, with 1 copy stored off-site.',
    tableHeading: 'Full comparison table',
    tableCaption: 'Comparison table of usable capacity, protection space and fault tolerance by RAID level',
    usableTbCol: 'Usable capacity (TB)',
    usableTibCol: 'Usable capacity (TiB)',
    protectionTbCol: 'Protection (TB)',
    efficiencyPctCol: 'Efficiency (%)',
    raid10Footnote:
      '* RAID 10 tolerates 1 failure guaranteed; up to half the drives can fail only if each failure lands in a different mirror pair.',
    decreaseDrives: 'Decrease number of drives',
    increaseDrives: 'Increase number of drives',
  },
  es: {
    configTitle: 'Su configuración',
    sameSizeNote: 'En esta versión, todos los discos del arreglo tienen el mismo tamaño.',
    driveWord: (n) => `${n} ${n === 1 ? 'disco' : 'discos'}`,
    rawCaption: (n, s, raw) => `${n} × ${s} TB = ${raw} TB brutos antes de cualquier protección.`,
    customLabel: 'Otro tamaño:',
    rawBoxTitle: 'Capacidad bruta',
    rawBoxSub: 'suma de todos los discos',
    compareTitle: 'Comparativo por nivel de RAID',
    usableLegend: 'Espacio útil',
    protectionLegend: 'Protección',
    selectedBadge: 'Seleccionado',
    unavailableBadge: 'No disponible',
    usableUnit: 'TB útiles',
    tibSuffix: 'como muestra el sistema',
    zeroFaultsWarn: '0 (una falla pierde todo)',
    howToReadTitle: 'Cómo leer este resultado',
    glossaryEfficiency: 'Eficiencia: porcentaje de capacidad bruta que queda libre para sus archivos.',
    glossaryProtection: 'Protección: espacio reservado para paridad o espejo ante fallas físicas.',
    summaryTitle: 'Resumen para guardar o compartir',
    summarySub: 'Texto listo para guardar en su cotización de discos o compartir.',
    selectedMarker: '<- seleccionado',
    warningTitle: 'RAID no es una copia de seguridad',
    warningScenarios: [
      {
        title: 'Borró un archivo',
        body: 'RAID replica el borrado al instante en todos los discos del volumen.',
      },
      {
        title: 'Ransomware o virus',
        body: 'Los archivos cifrados por malware se guardan así en todo el arreglo.',
      },
      {
        title: 'Robo, fuego o falla eléctrica',
        body: 'Si pierde el equipo NAS completo, todos los discos se pierden juntos.',
      },
    ],
    warningFooter:
      'Use RAID para disponibilidad y combínelo con la regla de respaldo 3-2-1: 3 copias, en 2 medios distintos, con 1 copia fuera de casa.',
    tableHeading: 'Tabla comparativa completa',
    tableCaption: 'Tabla comparativa de capacidad útil, protección y tolerancia a fallas por nivel RAID',
    usableTbCol: 'Capacidad útil (TB)',
    usableTibCol: 'Capacidad útil (TiB)',
    protectionTbCol: 'Protección (TB)',
    efficiencyPctCol: 'Eficiencia (%)',
    raid10Footnote:
      '* RAID 10 tolera 1 falla garantizada; soporta hasta la mitad de los discos solo si cada falla ocurre en pares espejo distintos.',
    decreaseDrives: 'Reducir cantidad de discos',
    increaseDrives: 'Aumentar cantidad de discos',
  },
}

function getFormulaLabel(row: RaidLevelResult, drives: number, sizeStr: string, usableStr: string, locale: Locale): string {
  switch (row.level) {
    case 'RAID 0':
      return `${drives} × ${sizeStr} TB = ${usableStr} TB`
    case 'RAID 1':
      return `1 × ${sizeStr} TB (${locale === 'en' ? 'mirror' : locale === 'es' ? 'espejo' : 'espelho'}) = ${usableStr} TB`
    case 'RAID 5':
      return `(${drives} - 1) × ${sizeStr} TB = ${usableStr} TB`
    case 'RAID 6':
      return `(${drives} - 2) × ${sizeStr} TB = ${usableStr} TB`
    case 'RAID 10':
      return `(${drives} / 2) × ${sizeStr} TB = ${usableStr} TB`
  }
}

export function NasRaidCalculatorClient({
  locale,
  initialDrives = RAID_DEFAULT_DRIVES,
  initialSizeTB = RAID_DEFAULT_SIZE_TB,
}: Props) {
  const dict = RAID_UI_DICTIONARY[locale]
  const ui = UI_TEXT[locale]
  const levelCopy = LEVEL_COPY[locale]

  const [drives, setDrives] = useState<number>(initialDrives)
  const [sizeTB, setSizeTB] = useState<number>(initialSizeTB)
  const [sizeInput, setSizeInput] = useState<string>(String(initialSizeTB))
  const [selectedLevel, setSelectedLevel] = useState<RaidLevelId>('RAID 5')
  const [copied, setCopied] = useState<boolean>(false)
  const initializedRef = useRef(false)
  const viewedRef = useRef(false)
  const startedRef = useRef(false)
  const completedRef = useRef('')
  const [interaction, setInteraction] = useState(0)

  const recordInteraction = () => {
    if (!startedRef.current) {
      startedRef.current = true
      trackEvent('tool_started', { tool_id: 'nas-raid', locale })
    }
    setInteraction((value) => value + 1)
  }

  useEffect(() => {
    if (viewedRef.current) return
    viewedRef.current = true
    trackEvent('tool_view', { tool_id: 'nas-raid', locale, category: 'homelab' })
  }, [locale])

  const drivesRangeId = useId()
  const drivesNumberId = useId()
  const sizeNumberId = useId()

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

  useEffect(() => {
    if (!initializedRef.current || typeof window === 'undefined') return
    const nextSearch = buildRaidQueryString(locale, drives, sizeTB, window.location.search)
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl)
    }
  }, [locale, drives, sizeTB])

  const results = useMemo(() => calculateRaid(drives, sizeTB), [drives, sizeTB])
  const rawTB = drives * sizeTB
  const sizeStr = formatSizeDisplay(sizeTB, locale)
  const rawStr = formatDecimal(rawTB, 2, locale)

  // Graceful fallback when selected level becomes unavailable (e.g. 4 -> 2 drives falls back to RAID 1)
  const activeRow = useMemo(() => {
    const exact = results.find((r) => r.level === selectedLevel && r.valid)
    if (exact) return exact
    return results.find((r) => r.level === 'RAID 1' && r.valid) ?? results.find((r) => r.valid) ?? results[0]
  }, [results, selectedLevel])

  useEffect(() => {
    if (!interaction || !activeRow.valid) return
    const key = `${drives}:${sizeTB}:${activeRow.level}`
    if (completedRef.current === key) return
    const timer = window.setTimeout(() => {
      completedRef.current = key
      trackEvent('tool_completed', { tool_id: 'nas-raid', locale })
    }, 600)
    return () => window.clearTimeout(timer)
  }, [interaction, drives, sizeTB, activeRow.level, activeRow.valid, locale])

  const summaryText = useMemo(() => {
    const base = buildRaidSummaryText(drives, sizeTB, results, locale)
    return base
      .split('\n')
      .map((line) => (line.startsWith(`- ${activeRow.level}:`) ? `${line} ${ui.selectedMarker}` : line))
      .join('\n')
  }, [drives, sizeTB, results, locale, activeRow.level, ui.selectedMarker])

  const handleDrivesChange = (nextValue: number) => {
    if (!Number.isFinite(nextValue)) return
    const clamped = Math.min(RAID_MAX_DRIVES, Math.max(RAID_MIN_DRIVES, Math.floor(nextValue)))
    if (clamped !== drives) {
      setDrives(clamped)
      recordInteraction()
    }
  }

  const handleSizePreset = (preset: number) => {
    if (preset !== sizeTB) recordInteraction()
    setSizeTB(preset)
    setSizeInput(String(preset))
  }

  const handleSizeInputChange = (raw: string) => {
    setSizeInput(raw)
    const normalized = raw.trim().replace(',', '.')
    if (/^\d+(\.\d+)?$/.test(normalized)) {
      const parsed = Number.parseFloat(normalized)
      if (Number.isFinite(parsed) && parsed >= RAID_MIN_SIZE_TB && parsed <= RAID_MAX_SIZE_TB) {
        if (parsed !== sizeTB) recordInteraction()
        setSizeTB(parsed)
      }
    }
  }

  const handleSizeInputBlur = () => {
    setSizeInput(String(sizeTB))
  }

  const handleCopySummary = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summaryText)
      } else {
        const ta = document.createElement('textarea')
        ta.value = summaryText
        ta.setAttribute('readonly', '')
        ta.style.position = 'absolute'
        ta.style.left = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        const success = document.execCommand('copy')
        document.body.removeChild(ta)
        if (!success) throw new Error('Clipboard unavailable')
      }
      setCopied(true)
      trackEvent('tool_result_exported', { tool_id: 'nas-raid', locale, format: 'clipboard' })
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
      trackEvent('tool_error', { tool_id: 'nas-raid', locale, error_category: 'clipboard' })
    }
  }

  const activeCopy = levelCopy[activeRow.level]

  return (
    <div className="pg-raid-root">
      {/* Main 2-column Muse Workspace */}
      <div className="pg-tool-workspace">
        {/* Left column: Configuration */}
        <section className="pg-tool-card" aria-label={ui.configTitle}>
          <h2 className="pg-tool-card-title">{ui.configTitle}</h2>
          <p className="pg-tool-card-sub">{ui.sameSizeNote}</p>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor={drivesNumberId} className="pg-control-label">
                {dict.drives}
              </label>
              <span className="pg-control-readout">{ui.driveWord(drives)}</span>
            </div>

            <div className="pg-stepper-row">
              <button
                type="button"
                className="pg-stepper-btn"
                aria-label={ui.decreaseDrives}
                disabled={drives <= RAID_MIN_DRIVES}
                onClick={() => handleDrivesChange(drives - 1)}
              >
                -
              </button>
              <div className="pg-slider-wrap">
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
                  className="pg-slider"
                />
                <div className="pg-slider-bounds" aria-hidden="true">
                  <span>{RAID_MIN_DRIVES}</span>
                  <span>{RAID_MAX_DRIVES}</span>
                </div>
              </div>
              <button
                type="button"
                className="pg-stepper-btn"
                aria-label={ui.increaseDrives}
                disabled={drives >= RAID_MAX_DRIVES}
                onClick={() => handleDrivesChange(drives + 1)}
              >
                +
              </button>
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
                className="pg-num-input"
                style={{ width: 62 }}
                inputMode="numeric"
              />
            </div>

            {/* Visual Drive Bay Icons */}
            <div className="pg-drive-bays" aria-hidden="true">
              {Array.from({ length: drives }).map((_, idx) => (
                <span key={idx} className="pg-drive-bay">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                    <rect x="4" y="3" width="16" height="18" rx="2.5" />
                    <circle cx="12" cy="11" r="4" />
                    <circle cx="12" cy="11" r="1.2" fill="currentColor" />
                    <line x1="8" y1="18" x2="16" y2="18" />
                  </svg>
                </span>
              ))}
            </div>
            <p className="pg-micro-formula">{ui.rawCaption(drives, sizeStr, rawStr)}</p>
          </div>

          <div className="pg-control-block">
            <div className="pg-control-header">
              <label htmlFor={sizeNumberId} className="pg-control-label">
                {dict.size}
              </label>
              <span className="pg-control-readout">{sizeStr} TB</span>
            </div>

            <div className="pg-pill-grid" role="group" aria-label={dict.size}>
              {RAID_DRIVE_SIZE_PRESETS.map((preset) => {
                const isActive = Math.abs(sizeTB - preset) < 1e-9
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSizePreset(preset)}
                    className={isActive ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
                    aria-pressed={isActive}
                  >
                    {preset} TB
                  </button>
                )
              })}
            </div>

            <div className="pg-custom-input-row">
              <span>{ui.customLabel}</span>
              <input
                id={sizeNumberId}
                type="number"
                min={RAID_MIN_SIZE_TB}
                max={RAID_MAX_SIZE_TB}
                step="any"
                value={sizeInput}
                onChange={(e) => handleSizeInputChange(e.target.value)}
                onBlur={handleSizeInputBlur}
                className="pg-num-input"
                inputMode="decimal"
              />
              <span className="pg-tool-mono">TB</span>
            </div>
          </div>

          <div className="pg-inset-summary">
            <div className="pg-inset-summary-label">
              <strong>{ui.rawBoxTitle}</strong>
              <span>{ui.rawBoxSub}</span>
            </div>
            <span className="pg-inset-summary-value">{formatSizeDisplay(rawTB, locale)} TB</span>
          </div>
        </section>

        {/* Right column: Interactive RAID Cards */}
        <section aria-live="polite" aria-label={ui.compareTitle}>
          <div className="pg-results-header">
            <h2>{ui.compareTitle}</h2>
            <div className="pg-legend">
              <span className="pg-legend-item">
                <span className="pg-dot-usable" aria-hidden="true" />
                {ui.usableLegend}
              </span>
              <span className="pg-legend-item">
                <span className="pg-dot-protection" aria-hidden="true" />
                {ui.protectionLegend}
              </span>
            </div>
          </div>

          <div className="pg-cards-grid" role="radiogroup" aria-label={ui.compareTitle}>
            {results.map((row) => {
              const info = levelCopy[row.level]
              const isSelected = row.valid && activeRow.level === row.level

              if (!row.valid) {
                const reasonText = row.reason ? formatInvalidReason(row.reason, locale) : ''
                return (
                  <button
                    key={row.level}
                    type="button"
                    disabled
                    role="radio"
                    aria-checked={false}
                    aria-disabled="true"
                    className="pg-option-card is-disabled"
                  >
                    <div className="pg-option-head">
                      <div>
                        <span className="pg-option-name">{row.level}</span>
                        <span className="pg-option-tagline">{info.tagline}</span>
                      </div>
                      <span className="pg-badge pg-badge-muted">{ui.unavailableBadge}</span>
                    </div>
                    <div className="pg-disabled-box">{reasonText}</div>
                  </button>
                )
              }

              const usableStr = formatDecimal(row.usableTB, 2, locale)
              const tibStr = formatDecimal(row.usableTiB, 2, locale)
              const protStr = formatDecimal(row.protectionTB, 2, locale)
              const effStr = formatDecimal(row.efficiencyPct, 1, locale)
              const usablePct = Math.min(100, Math.max(0, row.efficiencyPct))
              const protPct = Math.max(0, 100 - usablePct)
              const faultsLabel =
                row.faultTolerance.guaranteed === 0
                  ? ui.zeroFaultsWarn
                  : formatFaultTolerance(row.faultTolerance, locale)

              return (
                <button
                  key={row.level}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    if (row.level !== selectedLevel) recordInteraction()
                    setSelectedLevel(row.level)
                  }}
                  className={isSelected ? 'pg-option-card is-selected' : 'pg-option-card'}
                >
                  <div className="pg-option-head">
                    <div>
                      <span className="pg-option-name">{row.level}</span>
                      <span className="pg-option-tagline">{info.tagline}</span>
                    </div>
                    {isSelected ? (
                      <span className="pg-badge pg-badge-selected">{ui.selectedBadge}</span>
                    ) : null}
                  </div>

                  <div className="pg-metric-main">
                    <span className="pg-metric-big">{usableStr}</span>
                    <span className="pg-metric-unit">{ui.usableUnit}</span>
                  </div>
                  <p className="pg-metric-sub">
                    ≈ {tibStr} TiB ({ui.tibSuffix})
                  </p>

                  <div className="pg-seg-bar" aria-hidden="true">
                    <div className="pg-seg-usable" style={{ width: `${usablePct}%` }} />
                    {protPct > 0 ? (
                      <div className="pg-seg-protection" style={{ width: `${protPct}%` }} />
                    ) : null}
                  </div>

                  <p className="pg-card-formula">
                    {getFormulaLabel(row, drives, sizeStr, usableStr, locale)}
                  </p>

                  <div className="pg-spec-list">
                    <div className="pg-spec-row">
                      <span>{dict.protection}</span>
                      <strong>{protStr} TB</strong>
                    </div>
                    <div className="pg-spec-row">
                      <span>{dict.efficiency}</span>
                      <strong>{effStr}%</strong>
                    </div>
                    <div className="pg-spec-row">
                      <span>{dict.faults}</span>
                      <strong className={row.faultTolerance.guaranteed === 0 ? 'pg-spec-danger' : ''}>
                        {faultsLabel}
                      </strong>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      {/* Contextual Reading + Copyable Summary 50/50 Row */}
      <div className="pg-context-row">
        <section className="pg-tool-card" aria-live="polite">
          <h2 className="pg-tool-card-title">{ui.howToReadTitle}</h2>
          <p className="pg-tool-card-sub">{activeRow.level}</p>

          <div className="pg-verdict-box">
            <strong>
              {activeRow.level}: {formatDecimal(activeRow.usableTB, 2, locale)} TB (≈{' '}
              {formatDecimal(activeRow.usableTiB, 2, locale)} TiB).
            </strong>{' '}
            {activeCopy.verdict}
          </div>

          <p className="pg-context-copy">{activeCopy.detail}</p>

          <div className="pg-glossary-mini">
            <span>{ui.glossaryEfficiency}</span>
            <span>{ui.glossaryProtection}</span>
          </div>
        </section>

        <section className="pg-tool-card">
          <h2 className="pg-tool-card-title">{ui.summaryTitle}</h2>
          <p className="pg-tool-card-sub">{ui.summarySub}</p>

          <label htmlFor="raid-summary-text" className="sr-only">
            {ui.summaryTitle}
          </label>
          <textarea
            id="raid-summary-text"
            readOnly
            value={summaryText}
            className="pg-summary-textarea"
          />

          <button type="button" onClick={handleCopySummary} className="pg-btn-teal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            {copied ? dict.copied : dict.copy}
          </button>
        </section>
      </div>

      {/* Structured Amber Warning Banner with 3 Sub-cards */}
      <section className="pg-warning-banner" role="note" aria-label={ui.warningTitle}>
        <div className="pg-warning-head">
          <span className="pg-warning-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </span>
          <div>
            <h2>{ui.warningTitle}</h2>
            <p>{dict.warning}</p>
          </div>
        </div>

        <div className="pg-warning-grid">
          {ui.warningScenarios.map((item) => (
            <div key={item.title} className="pg-warning-subcard">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </div>
          ))}
        </div>

        <p className="pg-warning-footer">{ui.warningFooter}</p>
      </section>

      {/* Accessible Full Comparison Table (spec compliance & screen-reader friendly) */}
      <section className="pg-tool-card" style={{ marginBottom: 28 }}>
        <h2 className="pg-tool-card-title">{ui.tableHeading}</h2>
        <div className="raid-table-scroll" style={{ marginTop: 12 }}>
          <table className="raid-table">
            <caption className="sr-only">{ui.tableCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{dict.level}</th>
                <th scope="col">{ui.usableTbCol}</th>
                <th scope="col">{ui.usableTibCol}</th>
                <th scope="col">{ui.protectionTbCol}</th>
                <th scope="col">{ui.efficiencyPctCol}</th>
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
                    <td className="pg-tool-mono">
                      <strong>{formatDecimal(row.usableTB, 2, locale)} TB</strong>
                    </td>
                    <td className="pg-tool-mono">{formatDecimal(row.usableTiB, 2, locale)} TiB</td>
                    <td className="pg-tool-mono">{formatDecimal(row.protectionTB, 2, locale)} TB</td>
                    <td className="pg-tool-mono">{formatDecimal(row.efficiencyPct, 1, locale)}%</td>
                    <td>{formatFaultTolerance(row.faultTolerance, locale)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="raid-footnote">{ui.raid10Footnote}</p>
      </section>

      {/* MON-02 Pilot: Contextual Technical Recommendations (clearly labeled affiliate/partner links) */}
      <section className="pg-tool-card" style={{ marginBottom: 28 }} aria-label="Contextual hardware recommendations">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <h2 className="pg-tool-card-title" style={{ margin: 0 }}>
            {locale === 'en'
              ? `Compatible hardware for ${drives} × ${sizeStr} TB (${activeRow.level})`
              : locale === 'es'
                ? `Hardware compatible para ${drives} × ${sizeStr} TB (${activeRow.level})`
                : `Hardware compatível para ${drives} × ${sizeStr} TB (${activeRow.level})`}
          </h2>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#4b5b70',
              background: '#eef4fb',
              padding: '3px 8px',
              borderRadius: 4,
            }}
          >
            {locale === 'en' ? 'Affiliate links' : locale === 'es' ? 'Enlaces de afiliado' : 'Links de afiliado'}
          </span>
        </div>
        <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#4b5b70' }}>
          {locale === 'en'
            ? 'Disclosure: links below may earn a small commission at no extra cost to you. The RAID calculation above is 100% independent of commercial links.'
            : locale === 'es'
              ? 'Divulgación: los enlaces siguientes pueden generar una pequeña comisión sin costo extra para ti. El cálculo RAID anterior es 100% independiente.'
              : 'Divulgação comercial: os links abaixo podem gerar uma pequena comissão sem custo extra para você. O cálculo RAID acima é 100% independente.'}
        </p>

        {(() => {
          const amazonDomain =
            locale === 'en' ? 'www.amazon.com' : locale === 'es' ? 'www.amazon.es' : 'www.amazon.com.br'
          const amazonTag =
            locale === 'en'
              ? process.env.NEXT_PUBLIC_AMAZON_TAG_US?.trim()
              : locale === 'es'
                ? process.env.NEXT_PUBLIC_AMAZON_TAG_ES?.trim()
                : process.env.NEXT_PUBLIC_AMAZON_TAG_BR?.trim()
          const buildAmazonSearch = (query: string) => {
            const url = new URL(`https://${amazonDomain}/s`)
            url.searchParams.set('k', query)
            if (amazonTag) url.searchParams.set('tag', amazonTag)
            return url.toString()
          }
          const bayLabel = drives >= 4 ? '4 bay' : '2 bay'
          const items = [
            {
              category: 'nas_hdd',
              title:
                locale === 'en'
                  ? `CMR NAS Drives (${sizeStr} TB)`
                  : locale === 'es'
                    ? `Discos NAS CMR (${sizeStr} TB)`
                    : `HDs próprios para NAS CMR (${sizeStr} TB)`,
              desc:
                locale === 'en'
                  ? 'Prefer CMR drives (WD Red Plus, Seagate IronWolf) designed for 24/7 vibration and RAID rebuilds.'
                  : locale === 'es'
                    ? 'Prefiere discos CMR (WD Red Plus, Seagate IronWolf) pensados para 24/7 y reconstrucción RAID.'
                    : 'Prefira discos CMR (WD Red Plus ou Seagate IronWolf) feitos para operação 24/7 e reconstrução de RAID.',
              cta:
                locale === 'en' ? 'Compare NAS drives' : locale === 'es' ? 'Ver discos NAS' : 'Ver HDs NAS compatíveis',
              href: buildAmazonSearch(`WD Red Plus IronWolf ${Math.round(sizeTB)}TB NAS CMR`),
            },
            {
              category: 'nas_enclosure',
              title:
                locale === 'en'
                  ? `${bayLabel.toUpperCase()} NAS Enclosure`
                  : locale === 'es'
                    ? `Gabinete NAS ${bayLabel}`
                    : `Gabinete NAS (${drives >= 4 ? '4 baias' : '2 baias'})`,
              desc:
                locale === 'en'
                  ? `Diskless ${bayLabel} chassis sized for your ${drives}-drive ${activeRow.level} array.`
                  : locale === 'es'
                    ? `Chasis NAS de ${drives >= 4 ? '4 bahías' : '2 bahías'} adecuado para tu arreglo ${activeRow.level}.`
                    : `Equipamento de ${drives >= 4 ? '4 baias' : '2 baias'} compatível com seu arranjo de ${drives} discos em ${activeRow.level}.`,
              cta:
                locale === 'en' ? 'Check NAS models' : locale === 'es' ? 'Ver modelos NAS' : 'Ver modelos de NAS',
              href: buildAmazonSearch(`NAS ${bayLabel} Synology UGREEN`),
            },
            {
              category: 'ups',
              title:
                locale === 'en'
                  ? 'UPS / Battery Backup for NAS'
                  : locale === 'es'
                    ? 'SAI / UPS para proteger el RAID'
                    : 'Nobreak (UPS) para proteger o RAID',
              desc:
                locale === 'en'
                  ? 'Prevents dirty shutdowns and parity corruption during sudden power outages.'
                  : locale === 'es'
                    ? 'Evita apagones bruscos y corrupción de paridad durante cortes de energía.'
                    : 'Evita desligamento brusco e corrupção de paridade durante quedas de energia.',
              cta:
                locale === 'en' ? 'See UPS options' : locale === 'es' ? 'Ver opciones UPS' : 'Ver nobreaks para NAS',
              href: buildAmazonSearch(locale === 'pt' ? 'nobreak senoidal 600VA 1200VA' : 'UPS battery backup NAS pure sine wave'),
            },
          ]

          return (
            <div className="pg-warning-grid">
              {items.map((rec) => (
                <div key={rec.category} className="pg-warning-subcard" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <strong>{rec.title}</strong>
                    <p style={{ margin: '6px 0 0' }}>{rec.desc}</p>
                  </div>
                  <a
                    href={rec.href}
                    target="_blank"
                    rel="sponsored nofollow noopener noreferrer"
                    onClick={() =>
                      trackEvent('affiliate_click', {
                        tool_id: 'nas-raid',
                        locale,
                        partner_id: 'amazon',
                        product_category: rec.category,
                      })
                    }
                    style={{
                      display: 'inline-block',
                      fontWeight: 700,
                      fontSize: 13.5,
                      color: '#097bed',
                      textDecoration: 'none',
                    }}
                  >
                    {rec.cta} →
                  </a>
                </div>
              ))}
            </div>
          )
        })()}
      </section>
    </div>
  )
}
