#!/usr/bin/env node
/**
 * Affiliate official-links CSV importer (Phase 1, Mode 1 — no API).
 *
 * Parses data/affiliate-links-initial.csv (or --file=...), validates each official
 * pre-generated link against the provider allowlist, normalizes market/provider,
 * detects duplicates, and reports what would be imported. Dry-run by default.
 *
 *   node scripts/import-affiliate-links.mjs --dry-run            # report only (default)
 *   node scripts/import-affiliate-links.mjs --file=path.csv
 *
 * Commercial fields (price, commission) left null when absent — never coerced to 0.
 * Does NOT write to the database in this phase; persistence arrives with the
 * products/offers schema migration. This keeps the step verifiable and non-destructive.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { affiliateProviderRegistry } from '../src/lib/affiliateProviders.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function parseArgs(argv) {
  const args = { dryRun: true, file: path.resolve(__dirname, '../data/affiliate-links-initial.csv') }
  for (const token of argv) {
    if (token === '--apply') args.dryRun = false
    else if (token === '--dry-run') args.dryRun = true
    else if (token.startsWith('--file=')) args.file = path.resolve(token.slice('--file='.length))
  }
  return args
}

/** Minimal RFC-4180-ish CSV parser: handles quotes, escaped quotes, UTF-8, CRLF. */
export function parseCsv(text) {
  const rows = []
  let field = ''
  let record = []
  let inQuotes = false
  const clean = text.replace(/^\uFEFF/, '') // strip BOM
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

function normalizeMarket(raw) {
  const v = (raw || '').trim().toLowerCase()
  if (v === 'brasil' || v === 'brazil' || v === 'br') return 'BR'
  if (v === 'us' || v === 'usa' || v === 'eua' || v === 'estados unidos') return 'US'
  return (raw || '').trim().toUpperCase() || null
}

const VALID_TYPES = new Set(['product', 'search', 'category'])

export function analyzeImportRows(rows) {
  if (!rows.length) return { header: [], records: [], errors: ['empty file'], stats: {} }
  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col = (name) => header.indexOf(name)
  const errors = []
  const records = []
  const seen = new Set()
  let duplicates = 0
  let rejected = 0

  for (let i = 1; i < rows.length; i += 1) {
    const cols = rows[i]
    if (cols.length !== header.length) {
      errors.push(`row ${i + 1}: expected ${header.length} columns, got ${cols.length}`)
      rejected += 1
      continue
    }
    const get = (n) => { const p = col(n); return p >= 0 ? (cols[p] ?? '').trim() : '' }
    const provider = get('provider').toLowerCase()
    const type = get('type').toLowerCase()
    const market = normalizeMarket(get('market'))
    const affiliateUrl = get('affiliate_url')

    const adapter = affiliateProviderRegistry.get(provider)
    const rowErrors = []
    if (!adapter) rowErrors.push(`unknown provider "${provider}"`)
    else if (!adapter.isActive()) rowErrors.push(`provider "${provider}" not active`)
    if (!VALID_TYPES.has(type)) rowErrors.push(`invalid type "${type}"`)
    if (!market) rowErrors.push('missing market')
    if (!affiliateUrl) rowErrors.push('missing affiliate_url')
    else if (adapter && adapter.isActive() && !adapter.validateDestinationUrl(affiliateUrl)) {
      rowErrors.push(`affiliate_url not on ${provider} allowlist: ${affiliateUrl}`)
    }

    if (rowErrors.length) {
      errors.push(`row ${i + 1}: ${rowErrors.join('; ')}`)
      rejected += 1
      continue
    }

    const dedupeKey = `${provider}:${market}:${affiliateUrl}`
    if (seen.has(dedupeKey)) { duplicates += 1; continue }
    seen.add(dedupeKey)

    records.push({
      provider,
      type,
      category: get('category') || null,
      productName: get('product_name') || null,
      externalId: get('external_id') || null,
      originalUrl: get('original_url') || null,
      affiliateUrl,
      trackingId: get('tracking_id') || null,
      market,
      currency: get('currency') || null,
      price: get('price') ? Number(get('price')) : null, // null, never 0, when absent
      commission: get('commission') ? Number(get('commission')) : null,
      dedupeKey,
    })
  }

  const byProvider = {}
  const byType = {}
  for (const r of records) {
    byProvider[r.provider] = (byProvider[r.provider] || 0) + 1
    byType[r.type] = (byType[r.type] || 0) + 1
  }

  return {
    header,
    records,
    errors,
    stats: { total: rows.length - 1, accepted: records.length, duplicates, rejected, byProvider, byType },
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!fs.existsSync(args.file)) {
    console.error(`CSV not found: ${args.file}`)
    process.exit(1)
  }
  const text = fs.readFileSync(args.file, 'utf8')
  const result = analyzeImportRows(parseCsv(text))
  console.log(JSON.stringify({
    mode: args.dryRun ? 'dry_run' : 'apply',
    file: args.file,
    stats: result.stats,
    errors: result.errors,
    records: result.records,
    note: args.dryRun
      ? 'Dry-run: no database writes. Persistence requires the products/offers schema migration (next phase).'
      : 'Apply mode is a no-op until the products/offers schema migration lands.',
  }, null, 2))
  if (result.errors.length && !result.records.length) process.exit(1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
