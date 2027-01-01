#!/usr/bin/env node
/**
 * Seeds the 4 official AliExpress/Mercado Livre offers (Phase 2) into affiliate-products,
 * idempotently (by internalId). Validated + active so the relevance engine can surface them.
 * Never invents prices/availability; only the officially generated links are stored.
 *
 *   node scripts/seed_official_offers_v3.mjs           # apply
 *   node scripts/seed_official_offers_v3.mjs --dry-run # report only
 */
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

const dryRun = process.argv.includes('--dry-run')

// Load .env (DATABASE_URI host rewrite for local runs, mirroring existing scripts)
const envRaw = readFileSync('.env', 'utf8')
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (!m) continue
  let val = m[2].trim().replace(/^["']|["']$/g, '')
  if (m[1] === 'DATABASE_URI') val = val.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
  if (!process.env[m[1]]) process.env[m[1]] = val
}
if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
}

const OFFERS = [
  {
    internalId: 'ali-search-nas',
    provider: 'aliexpress',
    recommendationType: 'search',
    category: 'nas_enclosure',
    name: { pt: 'NAS e armazenamento na AliExpress', en: 'NAS & storage on AliExpress', es: 'NAS y almacenamiento en AliExpress' },
    description: { pt: 'Resultados de busca oficiais de NAS e armazenamento na AliExpress.', en: 'Official AliExpress search results for NAS and storage.', es: 'Resultados de búsqueda oficiales de NAS y almacenamiento en AliExpress.' },
    technicalJustification: { pt: 'Link de busca oficial gerado no painel AliExpress Portals (mercado BR).', en: 'Official search link generated in AliExpress Portals (BR market).', es: 'Enlace de búsqueda oficial generado en AliExpress Portals (mercado BR).' },
    officialUrlBR: 'https://s.click.aliexpress.com/e/_c3NKfxsY',
    relatedCategoriesCsv: 'homelab-self-hosting-nas',
    keywordsCsv: 'nas,armazenamento,storage,hd,ssd',
  },
  {
    internalId: 'ali-search-home-automation',
    provider: 'aliexpress',
    recommendationType: 'search',
    category: 'smart_home',
    name: { pt: 'Automação residencial na AliExpress', en: 'Home automation on AliExpress', es: 'Automatización del hogar en AliExpress' },
    description: { pt: 'Resultados de busca oficiais de automação residencial na AliExpress.', en: 'Official AliExpress search results for home automation.', es: 'Resultados de búsqueda oficiales de automatización del hogar en AliExpress.' },
    technicalJustification: { pt: 'Link de busca oficial gerado no painel AliExpress Portals (mercado BR).', en: 'Official search link generated in AliExpress Portals (BR market).', es: 'Enlace de búsqueda oficial generado en AliExpress Portals (mercado BR).' },
    officialUrlBR: 'https://s.click.aliexpress.com/e/_c4WY6Po0',
    relatedCategoriesCsv: 'automacao-residencial-local-sem-nuvem',
    keywordsCsv: 'zigbee,sensor,automacao,home assistant,tomada inteligente',
  },
  {
    internalId: 'ali-search-network-router',
    provider: 'aliexpress',
    recommendationType: 'search',
    category: 'networking',
    name: { pt: 'Redes e roteadores na AliExpress', en: 'Networking & routers on AliExpress', es: 'Redes y routers en AliExpress' },
    description: { pt: 'Resultados de busca oficiais de redes e roteadores na AliExpress.', en: 'Official AliExpress search results for networking and routers.', es: 'Resultados de búsqueda oficiales de redes y routers en AliExpress.' },
    technicalJustification: { pt: 'Link de busca oficial gerado no painel AliExpress Portals (mercado BR).', en: 'Official search link generated in AliExpress Portals (BR market).', es: 'Enlace de búsqueda oficial generado en AliExpress Portals (mercado BR).' },
    officialUrlBR: 'https://s.click.aliexpress.com/e/_c3JwA82o',
    relatedCategoriesCsv: 'homelab-self-hosting-nas',
    keywordsCsv: 'roteador,router,switch,rede,network,poe,2.5gbe',
  },
  {
    internalId: 'ml-product-tplink-ex1500',
    provider: 'mercadolivre',
    recommendationType: 'product',
    category: 'networking',
    name: { pt: 'TP-Link EX1500 Wi-Fi 6 AX1500 (Mercado Livre)', en: 'TP-Link EX1500 Wi-Fi 6 AX1500 (Mercado Livre)', es: 'TP-Link EX1500 Wi-Fi 6 AX1500 (Mercado Livre)' },
    description: { pt: 'Roteador Wi-Fi 6 AX1500 Dual Band, link oficial de afiliado do Mercado Livre.', en: 'Wi-Fi 6 AX1500 dual-band router, official Mercado Livre affiliate link.', es: 'Router Wi-Fi 6 AX1500 doble banda, enlace oficial de afiliado de Mercado Livre.' },
    technicalJustification: { pt: 'Link de produto oficial gerado no Linkbuilder do Mercado Livre (mercado BR, etiqueta ivonmatos).', en: 'Official product link generated in Mercado Livre Linkbuilder (BR market, tag ivonmatos).', es: 'Enlace de producto oficial generado en Linkbuilder de Mercado Livre (mercado BR, etiqueta ivonmatos).' },
    officialUrlBR: 'https://meli.la/1btMqNH',
    relatedCategoriesCsv: 'homelab-self-hosting-nas',
    keywordsCsv: 'roteador,router,wi-fi 6,tp-link,ex1500,ax1500',
  },
]

async function main() {
  const { default: configPromise } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config: configPromise })
  const results = []

  for (const offer of OFFERS) {
    const existing = await payload.find({
      collection: 'affiliate-products',
      where: { internalId: { equals: offer.internalId } },
      limit: 1,
      depth: 0,
    })
    const data = {
      provider: offer.provider,
      internalId: offer.internalId,
      recommendationType: offer.recommendationType,
      category: offer.category,
      name: offer.name.pt,
      description: offer.description.pt,
      technicalJustification: offer.technicalJustification.pt,
      validationStatus: 'validated',
      linkSource: 'official_catalog',
      validatedAt: new Date().toISOString(),
      active: true,
      availabilityConfirmed: true,
      priority: 20,
      markets: ['BR'],
      officialUrlBR: offer.officialUrlBR,
      relatedCategoriesCsv: offer.relatedCategoriesCsv,
      keywordsCsv: offer.keywordsCsv,
    }

    if (dryRun) {
      results.push({ internalId: offer.internalId, action: existing.docs[0] ? 'would_update' : 'would_create' })
      continue
    }

    let doc
    if (existing.docs[0]) {
      doc = await payload.update({ collection: 'affiliate-products', id: existing.docs[0].id, data, locale: 'pt' })
    } else {
      doc = await payload.create({ collection: 'affiliate-products', data, locale: 'pt' })
    }
    // Localize EN/ES names/descriptions
    for (const loc of ['en', 'es']) {
      await payload.update({
        collection: 'affiliate-products',
        id: doc.id,
        locale: loc,
        data: { name: offer.name[loc], description: offer.description[loc], technicalJustification: offer.technicalJustification[loc] },
      })
    }
    results.push({ internalId: offer.internalId, id: doc.id, action: existing.docs[0] ? 'updated' : 'created' })
  }

  console.log(JSON.stringify({ mode: dryRun ? 'dry_run' : 'apply', results }, null, 2))
  process.exit(0)
}

main().catch((err) => { console.error(err); process.exit(1) })
