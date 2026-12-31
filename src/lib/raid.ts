import type { Locale } from './site'

export type RaidLevelId = 'RAID 0' | 'RAID 1' | 'RAID 5' | 'RAID 6' | 'RAID 10'

export type RaidInvalidReason =
  | { code: 'minDrives'; min: number }
  | { code: 'evenDrives' }

export type RaidFaultTolerance = {
  guaranteed: number
  max: number
  hasFootnote?: boolean
}

export type RaidLevelResult = {
  level: RaidLevelId
  valid: boolean
  reason: RaidInvalidReason | null
  usableTB: number
  usableTiB: number
  protectionTB: number
  efficiencyPct: number
  faultTolerance: RaidFaultTolerance
}

export const RAID_MIN_DRIVES = 2
export const RAID_MAX_DRIVES = 12
export const RAID_DEFAULT_DRIVES = 4
export const RAID_DEFAULT_SIZE_TB = 8
export const RAID_MIN_SIZE_TB = 0.1
export const RAID_MAX_SIZE_TB = 100
export const RAID_DRIVE_SIZE_PRESETS = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24] as const

/** Exact decimal TB (10^12 bytes) to binary TiB (2^40 bytes) factor (~0.9094947). */
export const TB_TO_TIB_FACTOR = 1e12 / 2 ** 40

export type RaidDictionary = {
  drives: string
  size: string
  level: string
  usable: string
  protection: string
  efficiency: string
  faults: string
  copy: string
  copied: string
  minDrives: string
  evenDrives: string
  warning: string
}

/**
 * Fixed UI dictionary per locale. Never pass through machine translation.
 * "NAS" stays uppercase in all three locales; Portuguese preposition "nas" is never altered.
 */
export const RAID_UI_DICTIONARY: Record<Locale, RaidDictionary> = {
  pt: {
    drives: 'Quantidade de discos',
    size: 'Tamanho de cada disco (TB)',
    level: 'Nível',
    usable: 'Capacidade útil',
    protection: 'Proteção',
    efficiency: 'Eficiência',
    faults: 'Discos que podem falhar',
    copy: 'Copiar resumo',
    copied: 'Resumo copiado',
    minDrives: 'pede {min}+ discos',
    evenDrives: 'pede número par de discos',
    warning:
      'RAID não é backup. Ele protege contra a falha de um disco, não contra apagar, vírus, roubo ou incêndio. Mantenha cópia em outro lugar.',
  },
  en: {
    drives: 'Number of drives',
    size: 'Size of each drive (TB)',
    level: 'Level',
    usable: 'Usable capacity',
    protection: 'Protection',
    efficiency: 'Efficiency',
    faults: 'Drives that can fail',
    copy: 'Copy summary',
    copied: 'Summary copied',
    minDrives: 'needs {min}+ drives',
    evenDrives: 'needs an even number of drives',
    warning:
      'RAID is not a backup. It protects against a drive failure, not deletion, malware, theft or fire. Keep a copy somewhere else.',
  },
  es: {
    drives: 'Cantidad de discos',
    size: 'Tamaño de cada disco (TB)',
    level: 'Nivel',
    usable: 'Capacidad útil',
    protection: 'Protección',
    efficiency: 'Eficiencia',
    faults: 'Discos que pueden fallar',
    copy: 'Copiar resumen',
    copied: 'Resumen copiado',
    minDrives: 'pide {min}+ discos',
    evenDrives: 'pide un número par de discos',
    warning:
      'RAID no es una copia de seguridad. Protege contra la falla de un disco, no contra borrar, virus, robo o incendio. Guarde una copia en otro lugar.',
  },
}

export const RAID_QUERY_PARAM_NAMES: Record<Locale, { drives: string; size: string }> = {
  pt: { drives: 'discos', size: 'tamanho' },
  en: { drives: 'drives', size: 'size' },
  es: { drives: 'discos', size: 'tamano' },
}

export function tbToTiB(tb: number): number {
  return tb * TB_TO_TIB_FACTOR
}

export function calculateRaid(drives: number, sizeTB: number): RaidLevelResult[] {
  const n = Number.isFinite(drives) ? Math.floor(drives) : RAID_DEFAULT_DRIVES
  const s = Number.isFinite(sizeTB) && sizeTB > 0 ? sizeTB : RAID_DEFAULT_SIZE_TB
  const raw = n * s

  const makeValid = (
    level: RaidLevelId,
    usableTB: number,
    protectionTB: number,
    faultTolerance: RaidFaultTolerance,
  ): RaidLevelResult => ({
    level,
    valid: true,
    reason: null,
    usableTB,
    usableTiB: tbToTiB(usableTB),
    protectionTB,
    efficiencyPct: raw > 0 ? (usableTB / raw) * 100 : 0,
    faultTolerance,
  })

  const makeInvalid = (level: RaidLevelId, reason: RaidInvalidReason): RaidLevelResult => ({
    level,
    valid: false,
    reason,
    usableTB: 0,
    usableTiB: 0,
    protectionTB: 0,
    efficiencyPct: 0,
    faultTolerance: { guaranteed: 0, max: 0 },
  })

  const results: RaidLevelResult[] = []

  // RAID 0: 2+ drives
  if (n >= 2) {
    results.push(makeValid('RAID 0', n * s, 0, { guaranteed: 0, max: 0 }))
  } else {
    results.push(makeInvalid('RAID 0', { code: 'minDrives', min: 2 }))
  }

  // RAID 1: 2+ drives (mirror of all drives, usable = 1 drive)
  if (n >= 2) {
    results.push(makeValid('RAID 1', s, (n - 1) * s, { guaranteed: n - 1, max: n - 1 }))
  } else {
    results.push(makeInvalid('RAID 1', { code: 'minDrives', min: 2 }))
  }

  // RAID 5: 3+ drives
  if (n >= 3) {
    results.push(makeValid('RAID 5', (n - 1) * s, s, { guaranteed: 1, max: 1 }))
  } else {
    results.push(makeInvalid('RAID 5', { code: 'minDrives', min: 3 }))
  }

  // RAID 6: 4+ drives
  if (n >= 4) {
    results.push(makeValid('RAID 6', (n - 2) * s, 2 * s, { guaranteed: 2, max: 2 }))
  } else {
    results.push(makeInvalid('RAID 6', { code: 'minDrives', min: 4 }))
  }

  // RAID 10: even number, 4+ drives
  if (n < 4) {
    results.push(makeInvalid('RAID 10', { code: 'minDrives', min: 4 }))
  } else if (n % 2 !== 0) {
    results.push(makeInvalid('RAID 10', { code: 'evenDrives' }))
  } else {
    results.push(
      makeValid('RAID 10', (n / 2) * s, (n / 2) * s, {
        guaranteed: 1,
        max: n / 2,
        hasFootnote: true,
      }),
    )
  }

  return results
}

export function formatInvalidReason(reason: RaidInvalidReason, locale: Locale): string {
  const dict = RAID_UI_DICTIONARY[locale]
  if (reason.code === 'evenDrives') return dict.evenDrives
  return dict.minDrives.replace('{min}', String(reason.min))
}

export function formatDecimal(value: number, decimals: number, locale: Locale): string {
  const numLocale = locale === 'en' ? 'en-US' : locale === 'es' ? 'es-419' : 'pt-BR'
  return new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatSizeDisplay(sizeTB: number, locale: Locale): string {
  const isInt = Math.abs(sizeTB - Math.round(sizeTB)) < 1e-9
  return formatDecimal(sizeTB, isInt ? 0 : 2, locale)
}

export function formatFaultTolerance(ft: RaidFaultTolerance, locale: Locale): string {
  if (ft.hasFootnote) {
    if (locale === 'en') {
      return ft.max > 1 ? `${ft.guaranteed} guaranteed* (up to ${ft.max})` : `${ft.guaranteed} guaranteed*`
    }
    if (locale === 'es') {
      return ft.max > 1 ? `${ft.guaranteed} garantizado* (hasta ${ft.max})` : `${ft.guaranteed} garantizado*`
    }
    return ft.max > 1 ? `${ft.guaranteed} garantido* (até ${ft.max})` : `${ft.guaranteed} garantido*`
  }
  return String(ft.guaranteed)
}

export function parseRaidQueryParams(
  locale: Locale,
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>,
): { drives: number; sizeTB: number } {
  const keys = RAID_QUERY_PARAM_NAMES[locale]

  const getParam = (key: string): string | null => {
    if (searchParams instanceof URLSearchParams) {
      return searchParams.get(key)
    }
    const raw = searchParams[key]
    if (Array.isArray(raw)) return raw[0] ?? null
    return typeof raw === 'string' ? raw : null
  }

  const rawDrives = getParam(keys.drives)
  const rawSize = getParam(keys.size)

  let drives = RAID_DEFAULT_DRIVES
  if (rawDrives !== null && /^\d+$/.test(rawDrives.trim())) {
    const parsed = Number.parseInt(rawDrives.trim(), 10)
    if (parsed >= RAID_MIN_DRIVES && parsed <= RAID_MAX_DRIVES) {
      drives = parsed
    }
  }

  let sizeTB = RAID_DEFAULT_SIZE_TB
  if (rawSize !== null) {
    const normalized = rawSize.trim().replace(',', '.')
    if (/^\d+(\.\d+)?$/.test(normalized)) {
      const parsed = Number.parseFloat(normalized)
      if (Number.isFinite(parsed) && parsed >= RAID_MIN_SIZE_TB && parsed <= RAID_MAX_SIZE_TB) {
        sizeTB = parsed
      }
    }
  }

  return { drives, sizeTB }
}

export function buildRaidQueryString(locale: Locale, drives: number, sizeTB: number, currentSearch = ''): string {
  const keys = RAID_QUERY_PARAM_NAMES[locale]
  const params = new URLSearchParams(currentSearch)
  for (const names of Object.values(RAID_QUERY_PARAM_NAMES)) {
    params.delete(names.drives)
    params.delete(names.size)
  }
  params.set(keys.drives, String(drives))
  params.set(keys.size, String(sizeTB))
  return `?${params.toString()}`
}

export function buildRaidSummaryText(
  drives: number,
  sizeTB: number,
  results: RaidLevelResult[],
  locale: Locale,
): string {
  const dict = RAID_UI_DICTIONARY[locale]
  const rawTB = drives * sizeTB
  const header =
    locale === 'en'
      ? `NAS/RAID Summary (${drives} × ${formatSizeDisplay(sizeTB, locale)} TB = ${formatDecimal(rawTB, 2, locale)} TB raw):`
      : locale === 'es'
        ? `Resumen NAS/RAID (${drives} × ${formatSizeDisplay(sizeTB, locale)} TB = ${formatDecimal(rawTB, 2, locale)} TB brutos):`
        : `Resumo NAS/RAID (${drives} × ${formatSizeDisplay(sizeTB, locale)} TB = ${formatDecimal(rawTB, 2, locale)} TB brutos):`

  const lines = results
    .filter((row) => row.valid)
    .map((row) => {
      const usableTB = formatDecimal(row.usableTB, 2, locale)
      const usableTiB = formatDecimal(row.usableTiB, 2, locale)
      const protTB = formatDecimal(row.protectionTB, 2, locale)
      const eff = formatDecimal(row.efficiencyPct, 1, locale)
      const faults = formatFaultTolerance(row.faultTolerance, locale).replace('*', '')
      return `- ${row.level}: ${usableTB} TB (${usableTiB} TiB) | ${dict.protection}: ${protTB} TB | ${dict.efficiency}: ${eff}% | ${dict.faults}: ${faults}`
    })

  return [header, ...lines, '', dict.warning].join('\n')
}
