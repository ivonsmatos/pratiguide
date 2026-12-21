import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildRaidQueryString,
  buildRaidSummaryText,
  calculateRaid,
  formatDecimal,
  formatInvalidReason,
  parseRaidQueryParams,
  RAID_UI_DICTIONARY,
} from '../src/lib/raid.ts'

function byLevel(rows, level) {
  const row = rows.find((r) => r.level === level)
  assert.ok(row, `Missing row for ${level}`)
  return row
}

test('Acceptance #1: 4 x 8 TB RAID 5 -> 24 TB, 21.83 TiB, 8 TB protection, 75.0%, 1 failure', () => {
  const rows = calculateRaid(4, 8)
  const r5 = byLevel(rows, 'RAID 5')
  assert.equal(r5.valid, true)
  assert.equal(r5.usableTB, 24)
  assert.equal(r5.usableTiB.toFixed(2), '21.83')
  assert.equal(r5.protectionTB, 8)
  assert.equal(r5.efficiencyPct.toFixed(1), '75.0')
  assert.equal(r5.faultTolerance.guaranteed, 1)
})

test('Acceptance #2: 4 x 8 TB RAID 6 -> 16 TB, 14.55 TiB, 2 failures', () => {
  const rows = calculateRaid(4, 8)
  const r6 = byLevel(rows, 'RAID 6')
  assert.equal(r6.valid, true)
  assert.equal(r6.usableTB, 16)
  assert.equal(r6.usableTiB.toFixed(2), '14.55')
  assert.equal(r6.protectionTB, 16)
  assert.equal(r6.efficiencyPct.toFixed(1), '50.0')
  assert.equal(r6.faultTolerance.guaranteed, 2)
})

test('Acceptance #3: 4 x 8 TB RAID 10 -> 16 TB, 14.55 TiB, 1 guaranteed (up to 2)', () => {
  const rows = calculateRaid(4, 8)
  const r10 = byLevel(rows, 'RAID 10')
  assert.equal(r10.valid, true)
  assert.equal(r10.usableTB, 16)
  assert.equal(r10.usableTiB.toFixed(2), '14.55')
  assert.equal(r10.protectionTB, 16)
  assert.equal(r10.faultTolerance.guaranteed, 1)
  assert.equal(r10.faultTolerance.max, 2)
  assert.equal(r10.faultTolerance.hasFootnote, true)
})

test('Acceptance #4: 2 x 4 TB RAID 1 -> 4 TB usable, 50.0% efficiency', () => {
  const rows = calculateRaid(2, 4)
  const r1 = byLevel(rows, 'RAID 1')
  assert.equal(r1.valid, true)
  assert.equal(r1.usableTB, 4)
  assert.equal(r1.protectionTB, 4)
  assert.equal(r1.efficiencyPct.toFixed(1), '50.0')
  assert.equal(r1.faultTolerance.guaranteed, 1)
})

test('Acceptance #5: 2 x 4 TB RAID 0 -> 8 TB usable, 0 protection, 0 faults', () => {
  const rows = calculateRaid(2, 4)
  const r0 = byLevel(rows, 'RAID 0')
  assert.equal(r0.valid, true)
  assert.equal(r0.usableTB, 8)
  assert.equal(r0.protectionTB, 0)
  assert.equal(r0.efficiencyPct.toFixed(1), '100.0')
  assert.equal(r0.faultTolerance.guaranteed, 0)
})

test('Acceptance #6: 2 drives disables RAID 5, 6 and 10 with visible reasons', () => {
  const rows = calculateRaid(2, 8)
  const r5 = byLevel(rows, 'RAID 5')
  const r6 = byLevel(rows, 'RAID 6')
  const r10 = byLevel(rows, 'RAID 10')

  assert.equal(r5.valid, false)
  assert.equal(formatInvalidReason(r5.reason, 'pt'), 'pede 3+ discos')
  assert.equal(formatInvalidReason(r5.reason, 'en'), 'needs 3+ drives')
  assert.equal(formatInvalidReason(r5.reason, 'es'), 'pide 3+ discos')

  assert.equal(r6.valid, false)
  assert.equal(formatInvalidReason(r6.reason, 'pt'), 'pede 4+ discos')

  assert.equal(r10.valid, false)
  assert.equal(formatInvalidReason(r10.reason, 'pt'), 'pede 4+ discos')
})

test('Acceptance #7: 5 drives disables RAID 10 with even-number reason', () => {
  const rows = calculateRaid(5, 8)
  const r10 = byLevel(rows, 'RAID 10')
  assert.equal(r10.valid, false)
  assert.deepEqual(r10.reason, { code: 'evenDrives' })
  assert.equal(formatInvalidReason(r10.reason, 'pt'), 'pede número par de discos')
  assert.equal(formatInvalidReason(r10.reason, 'en'), 'needs an even number of drives')
  assert.equal(formatInvalidReason(r10.reason, 'es'), 'pide un número par de discos')
})

test('Acceptance #8: query param parsing, out-of-range fallback, decimals, and summary text', () => {
  assert.deepEqual(parseRaidQueryParams('pt', new URLSearchParams('discos=4&tamanho=8')), {
    drives: 4,
    sizeTB: 8,
  })
  assert.deepEqual(parseRaidQueryParams('en', new URLSearchParams('drives=6&size=7.5')), {
    drives: 6,
    sizeTB: 7.5,
  })
  assert.deepEqual(parseRaidQueryParams('es', new URLSearchParams('discos=8&tamano=12')), {
    drives: 8,
    sizeTB: 12,
  })
  // Out-of-range falls back to default 4 drives, 8 TB
  assert.deepEqual(parseRaidQueryParams('pt', new URLSearchParams('discos=99&tamanho=-5')), {
    drives: 4,
    sizeTB: 8,
  })
  assert.equal(buildRaidQueryString('pt', 4, 8), '?discos=4&tamanho=8')
  assert.equal(buildRaidQueryString('en', 4, 8), '?drives=4&size=8')
  assert.equal(buildRaidQueryString('es', 4, 8), '?discos=4&tamano=8')

  const rows = calculateRaid(4, 8)
  const summaryPt = buildRaidSummaryText(4, 8, rows, 'pt')
  assert.ok(summaryPt.includes('4 × 8 TB'))
  assert.ok(summaryPt.includes(formatDecimal(24, 2, 'pt')))
  assert.ok(summaryPt.includes(formatDecimal(21.83, 2, 'pt')))
  assert.ok(summaryPt.includes(RAID_UI_DICTIONARY.pt.warning))
})
