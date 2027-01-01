/**
 * Robust parser for official affiliate finance report CSVs.
 * - RFC-4180-ish: quoted fields, escaped quotes, commas inside quotes, CRLF, BOM.
 * - Decimal handling: accepts "1.234,56" (pt-BR) and "1234.56".
 * - Missing values preserved as null (never coerced to 0).
 * - Dedup key includes an optional transaction id so DIFFERENT transactions on the same
 *   day are NOT collapsed; only byte-identical (provider:market:tracking:date:txn) repeat.
 * - A foreign-currency row is only convertible when fxRate>0 AND fxSource AND fxDate exist.
 */

export type ParsedFinanceRow = {
  dedupeKey: string
  reportDate: string
  partner: string
  marketplace: string
  currency: string
  trackingId: string
  transactionId: string | null
  clicks: number | null
  orders: number | null
  itemsShipped: number | null
  itemsReturned: number | null
  commissions: number | null
  adjustments: number | null
  commissionsEstimated: number | null
  commissionsApproved: number | null
  commissionsCancelled: number | null
  commissionsPaid: number | null
  fxRate: number | null
  fxSource: string | null
  fxDate: string | null
  commissionsBRL: number | null
  paymentDate: string | null
  paymentStatus: string | null
}

export type FinanceCsvResult = {
  rows: ParsedFinanceRow[]
  errors: string[]
  skippedDuplicates: number
}

/** RFC-4180-ish row parser. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false
  const clean = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < clean.length; i += 1) {
    const c = clean[i]
    if (inQuotes) {
      if (c === '"') {
        if (clean[i + 1] === '"') { field += '"'; i += 1 } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') { record.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i += 1
      record.push(field); field = ''
      if (record.some((f) => f.length) || rows.length) rows.push(record)
      record = []
    } else field += c
  }
  if (field.length || record.length) { record.push(field); rows.push(record) }
  return rows.filter((r) => r.some((f) => f.trim().length))
}

/** Parse a numeric cell; returns null when absent/blank, number otherwise. Accepts pt-BR decimals. */
export function parseDecimal(raw: string | undefined): number | null {
  if (raw == null) return null
  const s = raw.trim()
  if (s === '') return null
  const hasDot = s.includes('.')
  const hasComma = s.includes(',')
  let normalized = s
  if (hasDot && hasComma) {
    // The RIGHTMOST of '.'/',' is the decimal separator; the other is the thousands sep.
    // Handles both "1.234,56" (pt-BR) and "1,234.56" (US).
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      // comma is decimal -> remove dots (thousands), comma -> dot
      normalized = s.replace(/\./g, '').replace(',', '.')
    } else {
      // dot is decimal -> remove commas (thousands)
      normalized = s.replace(/,/g, '')
    }
  } else if (hasComma) {
    // Only comma present: treat as decimal separator (pt-BR "48,50")
    normalized = s.replace(',', '.')
  }
  // Only dot, or no separator: already JS-parseable.
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

export function parseFinanceCsv(rawCsv: string): FinanceCsvResult {
  const grid = parseCsvRows(rawCsv)
  const errors: string[] = []
  if (grid.length < 2) return { rows: [], errors: ['empty or header-only CSV'], skippedDuplicates: 0 }

  const headers = grid[0].map((h) => h.trim().toLowerCase())
  const idx = (name: string) => headers.indexOf(name)
  const seen = new Set<string>()
  const rows: ParsedFinanceRow[] = []
  let skippedDuplicates = 0

  for (let i = 1; i < grid.length; i += 1) {
    const cols = grid[i]
    if (cols.length !== headers.length) {
      errors.push(`row ${i + 1}: expected ${headers.length} columns, got ${cols.length}`)
      continue
    }
    const cell = (name: string) => { const p = idx(name); return p >= 0 ? (cols[p] ?? '').trim() : '' }
    const dec = (name: string) => parseDecimal(idx(name) >= 0 ? cols[idx(name)] : undefined)

    const reportDate = cell('date') || cell('report_date')
    const partner = (cell('partner') || 'amazon').toLowerCase()
    const marketplace = (cell('marketplace') || 'BR').toUpperCase()
    const trackingId = cell('tracking_id')
    const transactionId = cell('transaction_id') || cell('order_id') || null
    const currency = (cell('currency') || (marketplace === 'BR' ? 'BRL' : 'USD')).toUpperCase()

    if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) { errors.push(`row ${i + 1}: invalid or missing date`); continue }
    if (!trackingId) { errors.push(`row ${i + 1}: missing tracking_id`); continue }

    // Dedup includes transactionId -> different transactions same day are kept.
    const dedupeKey = `${partner}:${marketplace}:${trackingId}:${reportDate}:${transactionId ?? 'agg'}`
    if (seen.has(dedupeKey)) { skippedDuplicates += 1; continue }
    seen.add(dedupeKey)

    // FX: only treat as documented when rate>0 AND source AND date all present (or native BRL).
    const fxRateRaw = dec('fx_rate')
    const fxSourceRaw = cell('fx_source') || null
    const fxDateRaw = cell('fx_date') || null
    let fxRate: number | null
    let fxSource: string | null
    let fxDate: string | null
    if (currency === 'BRL') {
      fxRate = 1; fxSource = fxSourceRaw ?? 'native_brl'; fxDate = fxDateRaw ?? reportDate
    } else if (fxRateRaw != null && fxRateRaw > 0 && fxSourceRaw && fxDateRaw) {
      fxRate = fxRateRaw; fxSource = fxSourceRaw; fxDate = fxDateRaw
    } else {
      fxRate = null; fxSource = fxSourceRaw; fxDate = fxDateRaw // incomplete FX -> not convertible
    }

    const commissions = dec('commissions')
    const commissionsBRL = fxRate != null && commissions != null ? Number((commissions * fxRate).toFixed(2)) : null

    rows.push({
      dedupeKey,
      reportDate,
      partner,
      marketplace,
      currency,
      trackingId,
      transactionId,
      clicks: dec('clicks'),
      orders: dec('orders'),
      itemsShipped: dec('items_shipped'),
      itemsReturned: dec('items_returned'),
      commissions,
      adjustments: dec('adjustments'),
      commissionsEstimated: dec('commissions_estimated'),
      commissionsApproved: dec('commissions_approved'),
      commissionsCancelled: dec('commissions_cancelled'),
      commissionsPaid: dec('commissions_paid'),
      fxRate,
      fxSource,
      fxDate,
      commissionsBRL,
      paymentDate: cell('payment_date') || null,
      paymentStatus: cell('payment_status') || null,
    })
  }

  return { rows, errors, skippedDuplicates }
}
