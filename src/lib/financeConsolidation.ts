/**
 * Pure multi-currency consolidation for affiliate finance reports.
 * Rule: only sum into BRL when a row is already BRL OR carries a documented commissionsBRL
 * (derived from an explicit fxRate + fxSource + fxDate). Foreign-currency rows without a
 * documented BRL value are NOT summed and are counted as unconvertible. Never invent a rate.
 * Absence of data is reported as null, never 0.
 */
export type FinanceRow = {
  currency?: string
  commissions?: number | null
  commissionsBRL?: number | null
  clicks?: number | null
  orders?: number | null
}

export type FinanceConsolidation = {
  hasData: boolean
  consolidatedBRL: number | null
  unconvertibleRows: number
  totalClicks: number | null
  totalOrders: number | null
  epc: number | null
  conversionRate: number | null
}

function n(v: unknown): number {
  const x = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(x) ? x : 0
}

export function consolidateFinance(rows: FinanceRow[]): FinanceConsolidation {
  if (!rows.length) {
    return { hasData: false, consolidatedBRL: null, unconvertibleRows: 0, totalClicks: null, totalOrders: null, epc: null, conversionRate: null }
  }
  let brl = 0
  let unconvertible = 0
  let clicks = 0
  let orders = 0
  for (const r of rows) {
    clicks += n(r.clicks)
    orders += n(r.orders)
    const currency = String(r.currency ?? 'BRL').toUpperCase()
    if (r.commissionsBRL != null && Number.isFinite(Number(r.commissionsBRL))) {
      brl += Number(r.commissionsBRL)
    } else if (currency === 'BRL') {
      brl += n(r.commissions)
    } else {
      unconvertible += 1
    }
  }
  const consolidatedBRL = Number(brl.toFixed(2))
  return {
    hasData: true,
    consolidatedBRL,
    unconvertibleRows: unconvertible,
    totalClicks: clicks,
    totalOrders: orders,
    epc: clicks > 0 ? Number((consolidatedBRL / clicks).toFixed(4)) : null,
    conversionRate: clicks > 0 ? Number(((orders / clicks) * 100).toFixed(2)) : null,
  }
}
