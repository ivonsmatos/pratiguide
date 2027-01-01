import assert from 'node:assert/strict'
import test from 'node:test'
import { consolidateFinance, isConvertible } from '../src/lib/financeConsolidation.ts'
import { parseFinanceCsv, parseDecimal } from '../src/lib/financeCsv.ts'

// --- FX validation (#1): foreign currency only convertible with rate+source+date ---
test('isConvertible requires fxRate>0 AND fxSource AND fxDate for foreign currency', () => {
  assert.equal(isConvertible({ currency: 'BRL' }), true)
  assert.equal(isConvertible({ currency: 'USD', fxRate: 5.5, fxSource: 'BCB_PTAX', fxDate: '2027-01-01' }), true)
  assert.equal(isConvertible({ currency: 'USD', fxRate: 5.5, fxSource: 'BCB_PTAX' }), false) // no date
  assert.equal(isConvertible({ currency: 'USD', fxRate: 5.5, fxDate: '2027-01-01' }), false) // no source
  assert.equal(isConvertible({ currency: 'USD', fxDate: '2027-01-01', fxSource: 'x' }), false) // no rate
  assert.equal(isConvertible({ currency: 'USD', fxRate: 0, fxSource: 'x', fxDate: 'y' }), false) // rate 0
})

test('empty => everything null, never 0', () => {
  const r = consolidateFinance([])
  assert.equal(r.hasData, false)
  assert.equal(r.consolidatedBRL, null)
  assert.equal(r.epc, null)
  assert.deepEqual(r.statusBRL, { estimated: null, approved: null, cancelled: null, paid: null })
})

// --- Never sum different currencies directly (#3), grouping (#2) ---
test('foreign row WITHOUT documented FX is not summed; USD and BRL never added directly', () => {
  const r = consolidateFinance([
    { provider: 'amazon', marketplace: 'BR', currency: 'BRL', commissions: 48.5, clicks: 120, orders: 4 },
    { provider: 'amazon', marketplace: 'US', currency: 'USD', commissions: 15, clicks: 80, orders: 2 }, // no fx
  ])
  assert.equal(r.consolidatedBRL, 48.5)
  assert.equal(r.unconvertibleRows, 1)
  assert.equal(r.byGroup.length, 2) // grouped by provider+market+currency
  const usd = r.byGroup.find((g) => g.currency === 'USD')
  assert.equal(usd.convertible, false)
  assert.equal(usd.commissionsBRL, null) // not converted
})

test('foreign row WITH full FX converts via rate (documented)', () => {
  const r = consolidateFinance([
    { provider: 'amazon', marketplace: 'US', currency: 'USD', commissions: 10, fxRate: 5.5, fxSource: 'BCB', fxDate: '2027-01-01', clicks: 50, orders: 1 },
  ])
  assert.equal(r.consolidatedBRL, 55) // 10 * 5.5
  assert.equal(r.unconvertibleRows, 0)
})

// --- Per-status individual conversion (#4) ---
test('status commissions converted individually per row currency', () => {
  const r = consolidateFinance([
    { currency: 'BRL', commissionsApproved: 20, commissionsPaid: 10 },
    { currency: 'USD', commissionsApproved: 4, commissionsPaid: 2, fxRate: 5, fxSource: 'BCB', fxDate: '2027-01-01' },
  ])
  assert.equal(r.statusBRL.approved, 40) // 20 + 4*5
  assert.equal(r.statusBRL.paid, 20) // 10 + 2*5
  assert.equal(r.statusBRL.estimated, null) // none provided -> Indisponível, not 0
  assert.equal(r.statusBRL.cancelled, null)
})

// --- EPC cohort compatibility (#8) ---
test('EPC uses convertible-clicks cohort, not total clicks', () => {
  const r = consolidateFinance([
    { currency: 'BRL', commissions: 100, clicks: 200, orders: 10 },       // convertible
    { currency: 'USD', commissions: 50, clicks: 300, orders: 5 },          // NOT convertible (no fx)
  ])
  assert.equal(r.consolidatedBRL, 100)
  assert.equal(r.convertibleClicks, 200) // only the BRL row's clicks
  assert.equal(r.totalClicks, 500)
  assert.equal(r.epc, 0.5) // 100 / 200 (cohort), NOT 100/500
})

// --- CSV parser robustness (#6) + missing as null (#7) ---
test('CSV parser handles quotes, commas-in-quotes, pt-BR decimals; missing stays null', () => {
  const csv = [
    'date,partner,marketplace,tracking_id,currency,clicks,commissions,fx_rate,fx_source,fx_date',
    '2027-01-01,amazon,"US, global",pratiguide-20,USD,80,"1.234,56",5.5,BCB_PTAX,2027-01-01',
  ].join('\n')
  const r = parseFinanceCsv(csv)
  assert.equal(r.rows.length, 1)
  assert.equal(r.rows[0].marketplace, 'US, GLOBAL') // comma inside quotes preserved, uppercased
  assert.equal(r.rows[0].commissions, 1234.56) // pt-BR decimal parsed
  assert.equal(r.rows[0].orders, null) // column absent -> null, not 0
})

test('parseDecimal: blank => null; pt-BR and plain both parse', () => {
  assert.equal(parseDecimal(''), null)
  assert.equal(parseDecimal(undefined), null)
  assert.equal(parseDecimal('1.234,56'), 1234.56)
  assert.equal(parseDecimal('1234.56'), 1234.56)
  assert.equal(parseDecimal('48,50'), 48.5)
})

// --- Dedup keeps different transactions same day (#9) ---
test('dedup keeps different transaction_id on same day; drops exact repeats', () => {
  const csv = [
    'date,partner,marketplace,tracking_id,currency,transaction_id,commissions',
    '2027-01-01,amazon,BR,pratiguidebr-20,BRL,TX1,10',
    '2027-01-01,amazon,BR,pratiguidebr-20,BRL,TX2,20', // different txn same day -> kept
    '2027-01-01,amazon,BR,pratiguidebr-20,BRL,TX1,10', // exact repeat -> dropped
  ].join('\n')
  const r = parseFinanceCsv(csv)
  assert.equal(r.rows.length, 2)
  assert.equal(r.skippedDuplicates, 1)
})

test('CSV invalid rows reported, not silently dropped', () => {
  const csv = [
    'date,partner,marketplace,tracking_id,currency,commissions',
    'not-a-date,amazon,BR,t,BRL,10',
    '2027-01-01,amazon,BR,,BRL,10', // missing tracking_id
  ].join('\n')
  const r = parseFinanceCsv(csv)
  assert.equal(r.rows.length, 0)
  assert.ok(r.errors.length >= 2)
})
