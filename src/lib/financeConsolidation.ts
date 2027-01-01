/**
 * Pure multi-currency consolidation for affiliate finance reports.
 *
 * Compliance rules (V3 audit):
 * - A foreign-currency commission is "converted" ONLY with a valid fxRate (>0) AND an
 *   identified fxSource AND an fxDate. Otherwise it is NOT summed into BRL (unconvertible).
 * - Never sum values in different currencies directly.
 * - Commissions are grouped by provider, market and currency.
 * - Status commissions (estimated/approved/cancelled/paid) are converted individually.
 * - EPC uses a compatible cohort: only the clicks of rows that actually contributed to the
 *   consolidated BRL (convertibleClicks), never total clicks that include unconvertible rows.
 * - Absence of data is null, never 0.
 */
export type FinanceRow = {
  provider?: string
  marketplace?: string
  currency?: string
  commissions?: number | null
  commissionsBRL?: number | null
  commissionsEstimated?: number | null
  commissionsApproved?: number | null
  commissionsCancelled?: number | null
  commissionsPaid?: number | null
  fxRate?: number | null
  fxSource?: string | null
  fxDate?: string | null
  clicks?: number | null
  orders?: number | null
}

export type CurrencyGroup = {
  provider: string
  marketplace: string
  currency: string
  clicks: number
  orders: number
  commissions: number
  convertible: boolean
  commissionsBRL: number | null
}

export type StatusTotalsBRL = {
  estimated: number | null
  approved: number | null
  cancelled: number | null
  paid: number | null
}

export type FinanceConsolidation = {
  hasData: boolean
  /** Sum in BRL of all CONVERTIBLE rows only. */
  consolidatedBRL: number | null
  /** Rows in foreign currency without a valid fxRate+fxSource+fxDate (not summed). */
  unconvertibleRows: number
  totalClicks: number | null
  totalOrders: number | null
  /** Clicks belonging to convertible rows — the cohort that matches consolidatedBRL. */
  convertibleClicks: number | null
  epc: number | null
  conversionRate: number | null
  byGroup: CurrencyGroup[]
  statusBRL: StatusTotalsBRL
}

function n(v: unknown): number {
  const x = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(x) ? x : 0
}

/** True when a row is BRL, or foreign with a fully documented FX (rate>0 + source + date). */
export function isConvertible(r: FinanceRow): boolean {
  const currency = String(r.currency ?? 'BRL').toUpperCase()
  if (currency === 'BRL') return true
  const rate = r.fxRate == null ? NaN : Number(r.fxRate)
  return Number.isFinite(rate) && rate > 0 && Boolean(r.fxSource && String(r.fxSource).trim()) && Boolean(r.fxDate)
}

/** Converts a value in the row's currency to BRL using its documented rate (or identity for BRL). */
function toBRL(value: number | null | undefined, r: FinanceRow): number | null {
  if (value == null || !Number.isFinite(Number(value))) return null
  const currency = String(r.currency ?? 'BRL').toUpperCase()
  if (currency === 'BRL') return Number(value)
  if (!isConvertible(r)) return null
  return Number(value) * Number(r.fxRate)
}

export function consolidateFinance(rows: FinanceRow[]): FinanceConsolidation {
  if (!rows.length) {
    return {
      hasData: false, consolidatedBRL: null, unconvertibleRows: 0, totalClicks: null, totalOrders: null,
      convertibleClicks: null, epc: null, conversionRate: null, byGroup: [],
      statusBRL: { estimated: null, approved: null, cancelled: null, paid: null },
    }
  }

  const groups = new Map<string, CurrencyGroup>()
  let brl = 0
  let unconvertible = 0
  let clicks = 0
  let orders = 0
  let convertibleClicks = 0
  let anyConvertibleCommission = false // tracks whether a known BRL commission value exists

  // Status totals in BRL: null until at least one row contributes (distinguishes "0 real" from "indisponível").
  const status: Record<keyof StatusTotalsBRL, { sum: number; any: boolean }> = {
    estimated: { sum: 0, any: false }, approved: { sum: 0, any: false },
    cancelled: { sum: 0, any: false }, paid: { sum: 0, any: false },
  }

  for (const r of rows) {
    const provider = String(r.provider ?? 'amazon').toLowerCase()
    const marketplace = String(r.marketplace ?? 'BR').toUpperCase()
    const currency = String(r.currency ?? 'BRL').toUpperCase()
    const key = `${provider}|${marketplace}|${currency}`
    const convertible = isConvertible(r)
    const rowCommission = n(r.commissions)
    const rowClicks = n(r.clicks)
    const rowOrders = n(r.orders)

    clicks += rowClicks
    orders += rowOrders

    const g = groups.get(key) ?? { provider, marketplace, currency, clicks: 0, orders: 0, commissions: 0, convertible, commissionsBRL: convertible ? 0 : null }
    g.clicks += rowClicks
    g.orders += rowOrders
    g.commissions += rowCommission
    if (convertible) {
      const brlVal = toBRL(r.commissionsBRL != null ? undefined : rowCommission, r)
      // Prefer an explicitly documented commissionsBRL; otherwise convert via rate.
      const documentedBRL = r.commissionsBRL != null && Number.isFinite(Number(r.commissionsBRL))
      const contribution = documentedBRL ? Number(r.commissionsBRL) : brlVal ?? 0
      // A commission value is "known" only if explicitly BRL-documented or a real commission figure exists.
      if (documentedBRL || (r.commissions != null && Number.isFinite(Number(r.commissions)))) {
        anyConvertibleCommission = true
      }
      brl += contribution
      convertibleClicks += rowClicks
      g.commissionsBRL = (g.commissionsBRL ?? 0) + contribution
    } else {
      unconvertible += 1
    }
    groups.set(key, g)

    // Per-status individual conversion (only convertible rows contribute to BRL status totals)
    for (const k of ['estimated', 'approved', 'cancelled', 'paid'] as const) {
      const field = ('commissions' + k[0].toUpperCase() + k.slice(1)) as keyof FinanceRow
      const raw = r[field] as number | null | undefined
      if (raw == null) continue
      const converted = toBRL(raw, r)
      if (converted == null) continue
      status[k].sum += converted
      status[k].any = true
    }
  }

  const round2 = (x: number) => Number(x.toFixed(2))
  const byGroup = [...groups.values()].map((g) => ({ ...g, commissions: round2(g.commissions), commissionsBRL: g.commissionsBRL == null ? null : round2(g.commissionsBRL) }))
  // If no convertible commission was known, consolidatedBRL is null (Indisponível), never 0.
  const consolidatedBRL = anyConvertibleCommission ? round2(brl) : null

  return {
    hasData: true,
    consolidatedBRL,
    unconvertibleRows: unconvertible,
    totalClicks: clicks,
    totalOrders: orders,
    convertibleClicks,
    // EPC only when there is a known BRL revenue AND clicks in its cohort.
    epc: consolidatedBRL !== null && convertibleClicks > 0 ? Number((consolidatedBRL / convertibleClicks).toFixed(4)) : null,
    // Conversion only when clicks>0 AND at least one row carries an orders figure
    // (0% is a real value when orders are present; null when orders data is absent).
    conversionRate:
      clicks > 0 && rows.some((r) => r.orders != null)
        ? Number(((orders / clicks) * 100).toFixed(2))
        : null,
    byGroup,
    statusBRL: {
      estimated: status.estimated.any ? round2(status.estimated.sum) : null,
      approved: status.approved.any ? round2(status.approved.sum) : null,
      cancelled: status.cancelled.any ? round2(status.cancelled.sum) : null,
      paid: status.paid.any ? round2(status.paid.sum) : null,
    },
  }
}
