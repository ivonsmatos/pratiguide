#!/usr/bin/env node
/**
 * Retroactive Batch Affiliate Processor (P2 - Section 5 & Section 8).
 *
 * Modes:
 * - Offline sample dry-run:
 *     node scripts/process-affiliates-batch.mjs --dry-run --sample=15
 * - Real PostgreSQL full corpus dry-run (all published articles in PT/EN/ES):
 *     node scripts/process-affiliates-batch.mjs --db --dry-run
 * - Real PostgreSQL controlled batch apply (with checkpoints, idempotency & rollback):
 *     node scripts/process-affiliates-batch.mjs --db --apply --batch-size=25
 * - Rollback a specific batchId in PostgreSQL:
 *     node scripts/process-affiliates-batch.mjs --db --rollback=batch-2027-...
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_AFFILIATE_CATALOG } from '../src/lib/affiliateCatalog.ts'
import { CATEGORY_FALLBACK_SEARCHES } from '../src/lib/affiliates.ts'
import { analyzeArticleForAffiliates } from '../src/lib/affiliateRelevanceEngine.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CHECKPOINT_PATH = path.resolve(__dirname, '../.affiliate-batch-checkpoint.json')

function parseArgs(argv) {
  const args = {
    dryRun: true,
    useDb: false,
    sample: 0,
    batchSize: 25,
    resume: false,
    rollback: null,
  }
  for (const token of argv) {
    if (token === '--apply') args.dryRun = false
    else if (token === '--dry-run') args.dryRun = true
    else if (token === '--db') args.useDb = true
    else if (token === '--resume') args.resume = true
    else if (token.startsWith('--sample=')) args.sample = Number(token.split('=')[1]) || 0
    else if (token.startsWith('--batch-size=')) args.batchSize = Math.max(1, Number(token.split('=')[1]) || 25)
    else if (token.startsWith('--rollback=')) args.rollback = token.split('=')[1] || null
  }
  return args
}

const BUILTIN_CORPUS_SAMPLE = [
  { id: '1', slug: 'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar', title: 'NAS caseiro: o que é, para que serve e quando vale a pena montar', categorySlug: 'homelab-self-hosting-nas', locale: 'pt' },
  { id: '2', slug: 'raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade', title: 'RAID 0, 1, 5, 6 e 10 explicado: qual protege seus arquivos de verdade', categorySlug: 'homelab-self-hosting-nas', locale: 'pt' },
  { id: '3', slug: 'backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez', title: 'Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez', categorySlug: 'homelab-self-hosting-nas', locale: 'pt' },
  { id: '4', slug: 'mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa', title: 'Mini PC ou PC antigo para homelab: como escolher sem gastar à toa', categorySlug: 'homelab-self-hosting-nas', locale: 'pt' },
  { id: '5', slug: 'home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos', title: 'Home Assistant para iniciantes: instalação no Raspberry Pi e primeiros dispositivos', categorySlug: 'automacao-residencial-local-sem-nuvem', locale: 'pt' },
  { id: '6', slug: 'coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar', title: 'Coordenador Zigbee: como escolher e posicionar para a rede não falhar', categorySlug: 'automacao-residencial-local-sem-nuvem', locale: 'pt' },
  { id: '7', slug: 'autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados', title: 'Autenticação em duas etapas: app, chave física FIDO2 e códigos de reserva', categorySlug: 'seguranca-digital-pratica', locale: 'pt' },
  { id: '8', slug: 'passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais', title: 'Passkeys sem mistério: o que são e como ativar nas contas principais', categorySlug: 'seguranca-digital-pratica', locale: 'pt' },
  { id: '9', slug: 'entreviste-seus-avos-hoje-20-perguntas-que-salvam-historias-que-se', title: 'Entreviste seus avós hoje: 20 perguntas que salvam histórias da família', categorySlug: 'genealogia-historia-da-familia', locale: 'pt' },
  { id: '10', slug: 'jatai-mandacaia-ou-urucu-qual-especie-combina-com-sua-regiao-e-espaco', title: 'Jataí, mandaçaia ou uruçu: qual espécie combina com sua região e espaço', categorySlug: 'meliponicultura-abelhas-sem-ferrao', locale: 'pt' },
  { id: '11', slug: 'homemade-nas-what-it-is-what-it-s-for-and-when-it-s-worth', title: 'Homemade NAS: how to choose 4-bay hardware and CMR drives for RAID 5', categorySlug: 'homelab-self-hosting-nas', locale: 'en' },
  { id: '12', slug: 'wireguard-on-homelab-vpn-itself-to-access-your-network', title: 'WireGuard on homelab: build a local VPN and 2.5GbE switch setup', categorySlug: 'homelab-self-hosting-nas', locale: 'en' },
  { id: '13', slug: 'zigbee2mqtt-or-zha-which-zigbee-integration-for-home-assistant', title: 'Zigbee2MQTT or ZHA: choosing a USB Zigbee coordinator for Home Assistant', categorySlug: 'automacao-residencial-local-sem-nuvem', locale: 'en' },
  { id: '14', slug: 'nas-casero-lo-que-es-lo-que-es-y-cuando-vale', title: 'NAS casero: cómo montar tu servidor con discos CMR y SAI UPS', categorySlug: 'homelab-self-hosting-nas', locale: 'es' },
  { id: '15', slug: 'como-elegir-coordinador-zigbee-para-home-assistant-local', title: 'Cómo elegir coordinador Zigbee USB para Home Assistant local', categorySlug: 'automacao-residencial-local-sem-nuvem', locale: 'es' },
]

export function runAffiliateBatchSimulation({ articles = BUILTIN_CORPUS_SAMPLE, sample = 0, enableFallback = false } = {}) {
  const fallback = enableFallback
    ? { enabled: true, searches: CATEGORY_FALLBACK_SEARCHES }
    : undefined
  const batchId = `batch-${new Date().toISOString().replace(/[:.]/g, '-')}`
  const subset = sample > 0 ? articles.slice(0, sample) : articles
  const dedupeKeys = new Set()

  let analyzed = 0
  let monetized = 0
  let discarded = 0
  let totalAutoPublished = 0
  let totalPendingReview = 0
  let duplicatesPrevented = 0

  const byLocale = { pt: 0, en: 0, es: 0 }
  const byCategory = {}
  const byMarketplace = { BR: 0, US: 0 }
  const relationsToPersist = []

  for (const article of subset) {
    analyzed += 1
    if (article.locale && article.locale in byLocale) byLocale[article.locale] += 1
    const catKey = article.categorySlug || 'uncategorized'
    byCategory[catKey] = byCategory[catKey] || { analyzed: 0, monetized: 0, pending: 0, discarded: 0 }
    byCategory[catKey].analyzed += 1

    const result = analyzeArticleForAffiliates({
      article,
      catalog: DEFAULT_AFFILIATE_CATALOG,
      fallback,
    })

    const uniqueAuto = []
    for (const match of result.autoPublished) {
      const key = `article:${article.id}:${match.productId}`
      if (dedupeKeys.has(key)) {
        duplicatesPrevented += 1
        continue
      }
      dedupeKeys.add(key)
      uniqueAuto.push(match)
      relationsToPersist.push({
        relationKey: key,
        contentType: 'article',
        contentId: String(article.id),
        contentSlug: article.slug,
        productInternalId: match.productId,
        recommendationType: match.recommendationType,
        relevanceScore: match.score,
        status: 'auto_published',
        placement: match.placement,
        batchId,
        matchedSignals: match.matchedSignals,
      })
      byMarketplace.BR += 1
      byMarketplace.US += 1
    }

    const uniquePending = []
    for (const match of result.pendingReview) {
      const key = `article:${article.id}:${match.productId}`
      if (dedupeKeys.has(key)) {
        duplicatesPrevented += 1
        continue
      }
      dedupeKeys.add(key)
      uniquePending.push(match)
      relationsToPersist.push({
        relationKey: key,
        contentType: 'article',
        contentId: String(article.id),
        contentSlug: article.slug,
        productInternalId: match.productId,
        recommendationType: match.recommendationType,
        relevanceScore: match.score,
        status: 'pending_review',
        placement: match.placement,
        batchId,
        matchedSignals: match.matchedSignals,
      })
    }

    if (uniqueAuto.length > 0) {
      monetized += 1
      byCategory[catKey].monetized += 1
      totalAutoPublished += uniqueAuto.length
    } else if (uniquePending.length > 0) {
      byCategory[catKey].pending += 1
    } else {
      discarded += 1
      byCategory[catKey].discarded += 1
    }
    totalPendingReview += uniquePending.length
  }

  return {
    batchId,
    articlesAnalyzed: analyzed,
    articlesMonetized: monetized,
    articlesWithoutCommercialOpportunity: discarded,
    totalAutoPublishedRelations: totalAutoPublished,
    totalPendingReviewRelations: totalPendingReview,
    duplicatesPrevented,
    validatedCatalogLinks: DEFAULT_AFFILIATE_CATALOG.filter((i) => i.validationStatus === 'validated').length,
    pendingCatalogProposals: DEFAULT_AFFILIATE_CATALOG.filter((i) => i.validationStatus !== 'validated').length,
    byLocale,
    byCategory,
    byMarketplace,
    relationsToPersist,
  }
}

function readDatabaseUri() {
  if (process.env.DATABASE_URI) return process.env.DATABASE_URI
  const envPath = path.resolve(__dirname, '../.env')
  if (fs.existsSync(envPath)) {
    const line = fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('DATABASE_URI='))
    if (line) return line.slice('DATABASE_URI='.length).trim()
  }
  return ''
}

async function runAgainstPostgres(args) {
  const { default: pg } = await import('pg')
  const connectionString = readDatabaseUri()
  if (!connectionString) {
    throw new Error('DATABASE_URI not found in environment or .env')
  }

  const client = new pg.Client({ connectionString })
  await client.connect()

  try {
    if (args.rollback) {
      const del = await client.query(
        'DELETE FROM content_affiliate_relations WHERE batch_id = $1',
        [args.rollback],
      )
      await client.query(
        `UPDATE affiliate_processing_logs SET status = 'rolled_back', updated_at = now() WHERE batch_id = $1`,
        [args.rollback],
      )
      return {
        mode: 'rollback',
        batchId: args.rollback,
        deletedRelations: del.rowCount ?? 0,
      }
    }

    // Fetch all published articles with PT/EN/ES localized titles/excerpts (avoiding duplicate relations across locales)
    const { rows } = await client.query(`
      SELECT
        a.id::text AS id,
        COALESCE(
          MAX(CASE WHEN al._locale = 'pt' THEN al.slug END),
          MAX(CASE WHEN al._locale = 'en' THEN al.slug END),
          MAX(CASE WHEN al._locale = 'es' THEN al.slug END)
        ) AS slug,
        COALESCE(
          MAX(CASE WHEN al._locale = 'pt' THEN al.title END),
          MAX(CASE WHEN al._locale = 'en' THEN al.title END),
          MAX(CASE WHEN al._locale = 'es' THEN al.title END)
        ) AS title,
        string_agg(DISTINCT COALESCE(al.title, '') || ' ' || COALESCE(al.excerpt, ''), ' ') AS combined_text,
        MAX(cl.slug) AS category_slug,
        CASE
          WHEN MAX(CASE WHEN al._locale = 'pt' AND al.title IS NOT NULL THEN 1 ELSE 0 END) = 1 THEN 'pt'
          WHEN MAX(CASE WHEN al._locale = 'en' AND al.title IS NOT NULL THEN 1 ELSE 0 END) = 1 THEN 'en'
          ELSE 'es'
        END AS primary_locale,
        COUNT(DISTINCT CASE WHEN al.title IS NOT NULL AND al.slug IS NOT NULL THEN al._locale END)::int AS locale_count
      FROM articles a
      JOIN articles_locales al ON al._parent_id = a.id
      LEFT JOIN categories_locales cl ON cl._parent_id = a.category_id AND cl._locale = 'pt'
      WHERE a._status = 'published'
      GROUP BY a.id
      ORDER BY a.id ASC
    `)

    const localeBreakdown = await client.query(`
      SELECT al._locale AS locale, COUNT(*)::int AS total
      FROM articles a
      JOIN articles_locales al ON al._parent_id = a.id
      WHERE a._status = 'published' AND al.title IS NOT NULL AND al.slug IS NOT NULL
      GROUP BY al._locale
    `)

    const articles = rows.map((r) => ({
      id: r.id,
      slug: r.slug || `article-${r.id}`,
      title: r.title || '',
      bodyText: r.combined_text || '',
      categorySlug: r.category_slug || undefined,
      locale: r.primary_locale,
    }))

    const report = runAffiliateBatchSimulation({ articles, sample: args.sample, enableFallback: true })
    const localizedCounts = Object.fromEntries(localeBreakdown.rows.map((r) => [r.locale, r.total]))

    if (!args.dryRun) {
      let persisted = 0
      const batchSize = args.batchSize
      for (let i = 0; i < report.relationsToPersist.length; i += batchSize) {
        const chunk = report.relationsToPersist.slice(i, i + batchSize)
        for (const rel of chunk) {
          await client.query(
            `
            INSERT INTO content_affiliate_relations (
              relation_key, content_type, content_id, content_slug,
              product_internal_id, recommendation_type, relevance_score,
              status, placement, batch_id, matched_signals, updated_at, created_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,now(),now())
            ON CONFLICT (relation_key) DO UPDATE SET
              relevance_score = EXCLUDED.relevance_score,
              status = CASE
                WHEN content_affiliate_relations.status IN ('manual_approved', 'disabled')
                  THEN content_affiliate_relations.status
                ELSE EXCLUDED.status
              END,
              placement = EXCLUDED.placement,
              batch_id = EXCLUDED.batch_id,
              matched_signals = EXCLUDED.matched_signals,
              updated_at = now()
            `,
            [
              rel.relationKey,
              rel.contentType,
              rel.contentId,
              rel.contentSlug,
              rel.productInternalId,
              rel.recommendationType,
              rel.relevanceScore,
              rel.status,
              rel.placement,
              rel.batchId,
              JSON.stringify(rel.matchedSignals),
            ],
          )
          persisted += 1
        }
        fs.writeFileSync(
          CHECKPOINT_PATH,
          JSON.stringify({ batchId: report.batchId, persisted, updatedAt: new Date().toISOString() }, null, 2),
          'utf8',
        )
      }

      await client.query(
        `
        INSERT INTO affiliate_processing_logs (
          batch_id, mode, status, articles_analyzed, articles_monetized,
          pending_count, error_count, checkpoint_cursor, summary, updated_at, created_at
        ) VALUES ($1, 'batch_apply', 'completed', $2, $3, $4, 0, $5, $6::jsonb, now(), now())
        `,
        [
          report.batchId,
          report.articlesAnalyzed,
          report.articlesMonetized,
          report.totalPendingReviewRelations,
          String(persisted),
          JSON.stringify({
            byLocale: localizedCounts,
            byCategory: report.byCategory,
            byMarketplace: report.byMarketplace,
            duplicatesPrevented: report.duplicatesPrevented,
          }),
        ],
      )
    }

    const { relationsToPersist: _omitted, ...publicSummary } = report
    return {
      mode: args.dryRun ? 'db_dry_run' : 'db_batch_apply',
      localizedEditionsCount: localizedCounts,
      ...publicSummary,
    }
  } finally {
    await client.end()
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (args.useDb) {
    const out = await runAgainstPostgres(args)
    console.log(JSON.stringify(out, null, 2))
    return
  }

  if (args.rollback) {
    console.log(JSON.stringify({ action: 'rollback', batchId: args.rollback, status: 'use_--db_flag_for_postgres' }, null, 2))
    return
  }

  const { relationsToPersist: _omitted, ...report } = runAffiliateBatchSimulation({ sample: args.sample })
  console.log(JSON.stringify({ mode: args.dryRun ? 'dry_run' : 'apply', ...report }, null, 2))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
