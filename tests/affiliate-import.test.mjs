import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCsv, analyzeImportRows } from '../scripts/import-affiliate-links.mjs'

const HEADER = 'provider,type,category,product_name,external_id,original_url,affiliate_url,tracking_id,market,currency,price,commission'

test('CSV parser: handles UTF-8, quoted fields with commas, and CRLF', () => {
  const csv = `${HEADER}\r\n` +
    'aliexpress,search,"Redes, roteadores",,,https://www.aliexpress.com/w/x.html,https://s.click.aliexpress.com/e/_c3,default,Brasil,,,\r\n'
  const rows = parseCsv(csv)
  assert.equal(rows.length, 2)
  assert.equal(rows[1][2], 'Redes, roteadores') // quoted comma preserved
})

test('Import: the four official initial links are accepted and normalized (Brasil -> BR)', () => {
  const csv = [
    HEADER,
    'aliexpress,search,NAS,,,https://www.aliexpress.com/w/wholesale-nas.html,https://s.click.aliexpress.com/e/_c3NKfxsY,default,Brasil,,,',
    'aliexpress,search,Automação residencial,,,https://www.aliexpress.com/w/wholesale-home-automation.html,https://s.click.aliexpress.com/e/_c4WY6Po0,default,Brasil,,,',
    'aliexpress,search,Redes e roteadores,,,https://www.aliexpress.com/w/wholesale-network-router.html,https://s.click.aliexpress.com/e/_c3JwA82o,default,Brasil,,,',
    'mercadolivre,product,Redes e roteadores,TP-Link EX1500,MLB27818723,,https://meli.la/1btMqNH,ivonmatos,Brasil,,,',
  ].join('\n')
  const r = analyzeImportRows(parseCsv(csv))
  assert.equal(r.errors.length, 0)
  assert.equal(r.stats.accepted, 4)
  assert.equal(r.stats.byProvider.aliexpress, 3)
  assert.equal(r.stats.byProvider.mercadolivre, 1)
  assert.ok(r.records.every((x) => x.market === 'BR'))
  // commercial fields stay null, never 0
  assert.equal(r.records[0].price, null)
  assert.equal(r.records[0].commission, null)
})

test('Import: detects the 14-vs-13 column mismatch described for the initial ML row', () => {
  const csv = [
    HEADER, // 12 columns actually — mimic a mismatch by adding a stray field
    'mercadolivre,product,Redes,TP-Link EX1500,MLB27818723,,https://meli.la/1btMqNH,ivonmatos,Brasil,,,,EXTRA',
  ].join('\n')
  const r = analyzeImportRows(parseCsv(csv))
  assert.ok(r.errors.some((e) => e.includes('expected') && e.includes('columns')))
  assert.equal(r.stats.accepted, 0)
})

test('Import: rejects non-allowlisted / malicious affiliate URLs', () => {
  const csv = [
    HEADER,
    'aliexpress,search,NAS,,,https://www.aliexpress.com/w/x.html,https://evil.example.com/e/_c3,default,BR,,,',
    'mercadolivre,product,Redes,X,MLB1,,http://meli.la/abc,ivonmatos,BR,,,', // not https
  ].join('\n')
  const r = analyzeImportRows(parseCsv(csv))
  assert.equal(r.stats.accepted, 0)
  assert.equal(r.stats.rejected, 2)
  assert.ok(r.errors.some((e) => e.includes('allowlist')))
})

test('Import: deduplicates identical provider+market+url rows', () => {
  const csv = [
    HEADER,
    'aliexpress,search,NAS,,,https://www.aliexpress.com/w/x.html,https://s.click.aliexpress.com/e/_cDUP,default,BR,,,',
    'aliexpress,search,NAS,,,https://www.aliexpress.com/w/x.html,https://s.click.aliexpress.com/e/_cDUP,default,BR,,,',
  ].join('\n')
  const r = analyzeImportRows(parseCsv(csv))
  assert.equal(r.stats.accepted, 1)
  assert.equal(r.stats.duplicates, 1)
})

test('Import: unknown or inactive provider is rejected', () => {
  const csv = [
    HEADER,
    'shopee,product,Redes,X,1,,https://shopee.com.br/x,tag,BR,,,', // shopee is planned/inactive
    'nubank,product,Redes,X,1,,https://nubank.com.br/x,tag,BR,,,', // unknown
  ].join('\n')
  const r = analyzeImportRows(parseCsv(csv))
  assert.equal(r.stats.accepted, 0)
  assert.ok(r.errors.some((e) => e.includes('not active')))
  assert.ok(r.errors.some((e) => e.includes('unknown provider')))
})
