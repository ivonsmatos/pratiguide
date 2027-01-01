import assert from 'node:assert/strict'
import test from 'node:test'
import { consolidateFinance } from '../src/lib/financeConsolidation.ts'

test('empty reports => everything Indisponível (null), never 0', () => {
  const r = consolidateFinance([])
  assert.equal(r.hasData, false)
  assert.equal(r.consolidatedBRL, null)
  assert.equal(r.totalClicks, null)
  assert.equal(r.epc, null)
  assert.equal(r.conversionRate, null)
})

test('BRL rows sum directly', () => {
  const r = consolidateFinance([
    { currency: 'BRL', commissions: 48.5, clicks: 120, orders: 4 },
    { currency: 'BRL', commissions: 10, clicks: 30, orders: 1 },
  ])
  assert.equal(r.consolidatedBRL, 58.5)
  assert.equal(r.totalClicks, 150)
  assert.equal(r.totalOrders, 5)
  assert.equal(r.unconvertibleRows, 0)
})

test('foreign currency WITH documented commissionsBRL is included', () => {
  const r = consolidateFinance([
    { currency: 'USD', commissions: 15, commissionsBRL: 82.5, clicks: 80, orders: 2 },
  ])
  assert.equal(r.consolidatedBRL, 82.5) // uses documented BRL, not the raw USD
  assert.equal(r.unconvertibleRows, 0)
})

test('foreign currency WITHOUT fxRate is NOT summed (no invented rate, USD+BRL never added)', () => {
  const r = consolidateFinance([
    { currency: 'BRL', commissions: 48.5, clicks: 120, orders: 4 },
    { currency: 'USD', commissions: 15, clicks: 80, orders: 2 }, // no commissionsBRL -> excluded
  ])
  assert.equal(r.consolidatedBRL, 48.5) // only the BRL row
  assert.equal(r.unconvertibleRows, 1)
  assert.equal(r.totalClicks, 200) // clicks still counted
})

test('EPC and conversion computed only with clicks > 0', () => {
  const r = consolidateFinance([{ currency: 'BRL', commissions: 100, clicks: 200, orders: 10 }])
  assert.equal(r.epc, 0.5) // 100/200
  assert.equal(r.conversionRate, 5) // 10/200 * 100
  const zero = consolidateFinance([{ currency: 'BRL', commissions: 0, clicks: 0, orders: 0 }])
  assert.equal(zero.epc, null)
  assert.equal(zero.conversionRate, null)
})
