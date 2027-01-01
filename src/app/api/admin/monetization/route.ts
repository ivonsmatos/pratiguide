import configPromise from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { loadAffiliateCatalog } from '@/lib/affiliateCatalog'
import { affiliateProviderRegistry } from '@/lib/affiliateProviders'
import { isValidAllowedAmazonUrl } from '@/lib/affiliates'
import { consolidateFinance } from '@/lib/financeConsolidation'

function isAuthorizedAdminOrEditor(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  const role = (user as { role?: string }).role
  return role === 'admin' || role === 'editor'
}

function parseOfficialFinanceCsv(rawCsv: string): Array<{
  dedupeKey: string
  reportDate: string
  partner: string
  marketplace: string
  currency: string
  trackingId: string
  clicks: number
  orders: number
  itemsShipped: number
  itemsReturned: number
  commissions: number
  adjustments: number
  fxRate: number | null
  fxSource: string | null
  fxDate: string | null
  commissionsBRL: number | null
}> {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const idx = (name: string) => headers.indexOf(name)

  const seen = new Set<string>()
  const rows = []

  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim())
    const reportDate = cols[idx('date')] || cols[idx('report_date')] || ''
    const partner = (cols[idx('partner')] || 'amazon').toLowerCase()
    const marketplace = (cols[idx('marketplace')] || 'BR').toUpperCase()
    const trackingId = cols[idx('tracking_id')] || ''
    const currency = (cols[idx('currency')] || (marketplace === 'BR' ? 'BRL' : 'USD')).toUpperCase()

    if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate) || !trackingId) continue

    const dedupeKey = `${partner}:${marketplace}:${trackingId}:${reportDate}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)

    const num = (colName: string) => {
      const pos = idx(colName)
      if (pos < 0) return 0
      const parsed = Number(cols[pos])
      return Number.isFinite(parsed) ? parsed : 0
    }

    const commissions = num('commissions')
    const rawFx = idx('fx_rate') >= 0 ? Number(cols[idx('fx_rate')]) : NaN
    const fxRate = Number.isFinite(rawFx) && rawFx > 0 ? rawFx : currency === 'BRL' ? 1 : null
    const fxSource = idx('fx_source') >= 0 ? cols[idx('fx_source')] || null : currency === 'BRL' ? 'native_brl' : null
    const fxDate = idx('fx_date') >= 0 ? cols[idx('fx_date')] || null : currency === 'BRL' ? reportDate : null
    const commissionsBRL = fxRate !== null ? Number((commissions * fxRate).toFixed(2)) : null

    rows.push({
      dedupeKey,
      reportDate,
      partner,
      marketplace,
      currency,
      trackingId,
      clicks: num('clicks'),
      orders: num('orders'),
      itemsShipped: num('items_shipped'),
      itemsReturned: num('items_returned'),
      commissions,
      adjustments: num('adjustments'),
      fxRate,
      fxSource,
      fxDate,
      commissionsBRL,
    })
  }

  return rows
}

export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isAuthorizedAdminOrEditor(user)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const statusFilter = url.searchParams.get('status') || ''
  const contentTypeFilter = url.searchParams.get('contentType') || ''
  const recTypeFilter = url.searchParams.get('recommendationType') || ''
  const format = url.searchParams.get('format') || 'json'

  const [articlesRes, catalog, relationsRes, financeRes, logsRes] = await Promise.all([
    payload.count({
      collection: 'articles',
      where: { _status: { equals: 'published' } },
    }),
    loadAffiliateCatalog(payload),
    payload
      .find({
        collection: 'content-affiliate-relations' as never,
        limit: 2000,
        pagination: false,
        depth: 0,
      })
      .catch(() => ({ docs: [] })),
    payload
      .find({
        collection: 'affiliate-performance-reports' as never,
        limit: 1000,
        pagination: false,
        depth: 0,
      })
      .catch(() => ({ docs: [] })),
    payload
      .find({
        collection: 'affiliate-processing-logs' as never,
        limit: 20,
        sort: '-createdAt',
        depth: 0,
      })
      .catch(() => ({ docs: [] })),
  ])

  const allRelations = (relationsRes.docs ?? []) as Array<Record<string, unknown>>
  const filteredRelations = allRelations.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false
    if (contentTypeFilter && r.contentType !== contentTypeFilter) return false
    if (recTypeFilter && r.recommendationType !== recTypeFilter) return false
    return true
  })

  const monetizedArticleIds = new Set(
    allRelations
      .filter((r) => r.contentType === 'article' && (r.status === 'auto_published' || r.status === 'manual_approved'))
      .map((r) => String(r.contentId)),
  )

  const publishedArticles = articlesRes.totalDocs
  const monetizedArticles = monetizedArticleIds.size
  const coveragePct = publishedArticles > 0 ? Number(((monetizedArticles / publishedArticles) * 100).toFixed(1)) : 0

  const activeRelations = allRelations.filter((r) => r.status === 'auto_published' || r.status === 'manual_approved').length
  const pendingRelations = allRelations.filter((r) => r.status === 'pending_review').length
  const discardedRelations = allRelations.filter((r) => r.status === 'disabled').length

  const unavailableProducts = catalog.filter((p) => !p.active || !p.availabilityConfirmed || p.validationStatus !== 'validated').length

  // Offers by provider (from the catalog) and active relations by provider
  // (mapped via product_internal_id prefix / catalog lookup).
  const offersByProvider: Record<string, number> = {}
  const providerByProductId = new Map<string, string>()
  const categoryProviderCoverage = new Map<string, Set<string>>()
  for (const p of catalog) {
    const prov = (p as { provider?: string }).provider ?? 'amazon'
    offersByProvider[prov] = (offersByProvider[prov] || 0) + 1
    providerByProductId.set(p.id, prov)
    for (const cat of p.relatedCategories ?? []) {
      if (!categoryProviderCoverage.has(cat)) categoryProviderCoverage.set(cat, new Set())
      categoryProviderCoverage.get(cat)!.add(prov)
    }
  }

  // Opportunities queue: per editorial category, which ACTIVE providers still lack an offer.
  // This never invents links — it only flags where an official link should be generated manually.
  const ACTIVE_PROVIDERS = ['amazon', 'aliexpress', 'mercadolivre']
  const EDITORIAL_CATEGORIES = [
    'reparo-domestico-manutencao-da-casa', 'seguranca-digital-pratica', 'genealogia-historia-da-familia',
    'automacao-residencial-local-sem-nuvem', 'homelab-self-hosting-nas', 'meliponicultura-abelhas-sem-ferrao',
    'energia-em-casa', 'mobilidade-eletrica', 'organizacao-da-vida-adulta', 'pets-pratico', 'ia-pratica',
    'bicicleta-e-ar-livre', 'foto-e-video-com-celular', 'horta-produtiva', 'audio-em-casa-e-vinil',
    'impressao-3d', 'marcenaria',
  ]
  const opportunitiesQueue = EDITORIAL_CATEGORIES.map((cat) => {
    const present = categoryProviderCoverage.get(cat) ?? new Set<string>()
    const missing = ACTIVE_PROVIDERS.filter((p) => !present.has(p))
    return { category: cat, providersPresent: [...present], providersMissing: missing }
  }).filter((o) => o.providersMissing.length > 0)
  const relationsByProvider: Record<string, number> = {}
  for (const r of allRelations) {
    if (r.status !== 'auto_published' && r.status !== 'manual_approved') continue
    const pid = String(r.productInternalId ?? '')
    const prov = pid.startsWith('fallback-') ? 'amazon' : providerByProductId.get(pid) ?? 'amazon'
    relationsByProvider[prov] = (relationsByProvider[prov] || 0) + 1
  }

  // Real financial metrics strictly from official imported reports (never fabricated).
  // Indisponível (null) is distinct from 0.
  const financeDocs = (financeRes.docs ?? []) as Array<Record<string, unknown>>
  const hasRealFinanceData = financeDocs.length > 0
  const num = (v: unknown) => (typeof v === 'number' ? v : Number(v))
  const sumField = (field: string) =>
    hasRealFinanceData ? Number(financeDocs.reduce((s, d) => s + (Number.isFinite(num(d[field])) ? num(d[field]) : 0), 0).toFixed(2)) : null

  const consolidation = consolidateFinance(
    financeDocs.map((d) => ({
      currency: d.currency as string | undefined,
      commissions: d.commissions as number | null | undefined,
      commissionsBRL: d.commissionsBRL as number | null | undefined,
      clicks: d.clicks as number | null | undefined,
      orders: d.orders as number | null | undefined,
    })),
  )
  const totalClicks = consolidation.totalClicks
  const totalOrders = consolidation.totalOrders
  const consolidatedBRL = consolidation.consolidatedBRL
  const unconvertibleRows = consolidation.unconvertibleRows

  const commissionsByStatus = hasRealFinanceData
    ? { estimated: sumField('commissionsEstimated'), approved: sumField('commissionsApproved'), cancelled: sumField('commissionsCancelled'), paid: sumField('commissionsPaid') }
    : { estimated: null, approved: null, cancelled: null, paid: null }

  // Per-marketplace breakdown (original currency preserved; no cross-currency sum).
  const financeByMarketplace: Record<string, { currency: string; clicks: number; orders: number; commissions: number }> = {}
  for (const d of financeDocs) {
    const mk = String(d.marketplace ?? 'BR').toUpperCase()
    const cur = String(d.currency ?? 'BRL').toUpperCase()
    const row = (financeByMarketplace[mk] ??= { currency: cur, clicks: 0, orders: 0, commissions: 0 })
    row.clicks += Number(d.clicks || 0)
    row.orders += Number(d.orders || 0)
    row.commissions += Number(d.commissions || 0)
  }

  const epc = consolidation.epc
  const conversionRate = consolidation.conversionRate
  const totalCommissionsBRL = consolidatedBRL

  if (url.searchParams.get('export') === 'opportunities') {
    const header = 'category,providersPresent,providersMissing'
    const rows = opportunitiesQueue.map((o) =>
      [o.category, o.providersPresent.join('|'), o.providersMissing.join('|')]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    )
    return new NextResponse([header, ...rows].join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pratiguide-affiliate-opportunities.csv"',
      },
    })
  }

  if (format === 'csv') {
    const header = 'relationKey,contentType,contentId,contentSlug,productInternalId,recommendationType,relevanceScore,status,placement'
    const rows = filteredRelations.map((r) =>
      [
        r.relationKey,
        r.contentType,
        r.contentId,
        r.contentSlug ?? '',
        r.productInternalId,
        r.recommendationType,
        r.relevanceScore,
        r.status,
        r.placement,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(','),
    )
    return new NextResponse([header, ...rows].join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pratiguide-monetization-report.csv"',
      },
    })
  }

  return NextResponse.json({
    kpis: {
      publishedArticles,
      monetizedArticles,
      coveragePct,
      activeRelations,
      pendingRelations,
      discardedRelations,
      catalogProducts: catalog.length,
      unavailableProducts,
      // Explicitly null when not imported from authorized GA4/Amazon reports
      impressions: null,
      clicks: totalClicks,
      ctr: null,
      confirmedOrders: totalOrders,
      confirmedCommissionsBRL: totalCommissionsBRL,
      consolidatedBRL,
      unconvertibleRows,
      conversionRate,
      epc,
      rpm: null,
      hasRealFinanceData,
      commissionsByStatus,
    },
    financeByMarketplace,
    providers: affiliateProviderRegistry.listAll(),
    offersByProvider,
    relationsByProvider,
    opportunitiesQueue,
    activeProviders: affiliateProviderRegistry.listActive().map((p) => ({ id: p.id, name: p.name })),
    pendingReviewItems: filteredRelations
      .filter((r) => r.status === 'pending_review')
      .slice(0, 50),
    recentLogs: logsRes.docs ?? [],
  })
}

export async function POST(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isAuthorizedAdminOrEditor(user)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const action = typeof body?.action === 'string' ? body.action : ''

  if (action === 'approve_relation' || action === 'reject_relation') {
    const id = body?.id
    if (!id) return NextResponse.json({ error: 'Missing relation id' }, { status: 400 })
    const nextStatus = action === 'approve_relation' ? 'manual_approved' : 'disabled'
    const updated = await payload.update({
      collection: 'content-affiliate-relations' as never,
      id: String(id),
      data: { status: nextStatus } as never,
    })
    return NextResponse.json({ ok: true, updated })
  }

  if (action === 'validate_link') {
    const url = typeof body?.url === 'string' ? body.url : ''
    const market = body?.market === 'BR' || body?.market === 'US' ? body.market : undefined
    return NextResponse.json({ ok: true, valid: isValidAllowedAmazonUrl(url, market) })
  }

  if (action === 'reprocess_article') {
    const articleId = typeof body?.articleId === 'string' ? body.articleId : ''
    if (!articleId) return NextResponse.json({ error: 'Missing articleId' }, { status: 400 })
    await payload.jobs.queue({
      task: 'process-article-affiliates' as never,
      input: { articleId, batchId: 'admin-reprocess' } as never,
    })
    return NextResponse.json({ ok: true, queued: true, articleId })
  }

  if (action === 'import_finance_csv') {
    const csvText = typeof body?.csv === 'string' ? body.csv : ''
    const sourceFile = typeof body?.sourceFile === 'string' ? body.sourceFile : 'manual-import.csv'
    const rows = parseOfficialFinanceCsv(csvText)
    if (!rows.length) {
      return NextResponse.json({ error: 'No valid rows found in CSV' }, { status: 400 })
    }

    let created = 0
    let updated = 0
    for (const row of rows) {
      const existing = await payload.find({
        collection: 'affiliate-performance-reports' as never,
        where: { dedupeKey: { equals: row.dedupeKey } },
        limit: 1,
        depth: 0,
      })
      const docData = { ...row, sourceFile }
      if (existing.docs[0]) {
        await payload.update({
          collection: 'affiliate-performance-reports' as never,
          id: String((existing.docs[0] as { id: string | number }).id),
          data: docData as never,
        })
        updated += 1
      } else {
        await payload.create({
          collection: 'affiliate-performance-reports' as never,
          data: docData as never,
        })
        created += 1
      }
    }
    return NextResponse.json({ ok: true, created, updated, totalProcessed: rows.length })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}
