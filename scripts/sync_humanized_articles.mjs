import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

if (!process.env.DATABASE_URI) {
  const envRaw = readFileSync('.env', 'utf8')
  for (const line of envRaw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (!m) continue
    let val = m[2].trim().replace(/^["']|["']$/g, '')
    if (m[1] === 'DATABASE_URI') {
      val = val.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
    }
    if (!process.env[m[1]]) process.env[m[1]] = val
  }
} else {
  process.env.DATABASE_URI = process.env.DATABASE_URI.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
}

const py = spawnSync('python', ['scripts/humanize_articles.py'], {
  cwd: process.cwd(),
  encoding: 'utf8',
  maxBuffer: 100 * 1024 * 1024,
})
if (py.status !== 0) {
  process.stderr.write(py.stderr || py.stdout)
  process.exit(py.status ?? 1)
}

const items = JSON.parse(py.stdout)
const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

// Strip em-dashes recursively from preserved editorial articles (#1 and #2) while setting their exact calendar publishedAt
function stripEmdashDeep(value) {
  if (typeof value === 'string') {
    return value.replace(/\s*—\s*/g, ': ')
  }
  if (Array.isArray(value)) return value.map(stripEmdashDeep)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = stripEmdashDeep(v)
    }
    return out
  }
  return value
}

const existing = await payload.find({
  collection: 'articles',
  locale: 'pt',
  limit: 400,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const bySlug = new Map(existing.docs.map((doc) => [String(doc.slug), doc]))

const PRESERVE_EDITORIAL = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300])
let updated = 0
let preservedCleaned = 0

for (const item of items) {
  const current = bySlug.get(item.slug)
  if (!current) continue

  if (PRESERVE_EDITORIAL.has(item.number)) {
    const cleaned = {
      title: stripEmdashDeep(current.title),
      excerpt: stripEmdashDeep(current.excerpt),
      publishedAt: item.publishedAt,
      content: stripEmdashDeep(current.content),
      seo: stripEmdashDeep(current.seo),
      answer: stripEmdashDeep(current.answer),
    }
    await payload.update({
      collection: 'articles',
      id: current.id,
      locale: 'pt',
      data: cleaned,
      draft: false,
      overrideAccess: true,
      context: { skipTranslation: true },
    })
    preservedCleaned++
    continue
  }

  await payload.update({
    collection: 'articles',
    id: current.id,
    locale: 'pt',
    data: {
      title: item.title,
      excerpt: item.excerpt,
      publishedAt: item.publishedAt,
      lastFactCheckedAt: item.lastFactCheckedAt,
      content: item.content,
      seo: item.seo,
      answer: item.answer,
      _status: 'published',
    },
    draft: false,
    overrideAccess: true,
    context: { skipTranslation: true },
  })
  updated++
  if (updated % 50 === 0 || updated === items.length - PRESERVE_EDITORIAL.size) {
    process.stdout.write(`HUMANIZED ${updated}/${items.length - PRESERVE_EDITORIAL.size} (latest: #${item.number} ${item.publishedAt.slice(0, 10)})\n`)
  }
}

// Also translate the 6 categories into EN and ES so EN/ES hubs never fall back or break!
const categoryTranslations = {
  'homelab-self-hosting-nas': {
    en: { name: 'Homelab, Self-hosting and NAS', slug: 'homelab-self-hosting-nas', description: 'Practical guides for home servers, Docker, NAS, RAID, and tested 3-2-1 backups.' },
    es: { name: 'Homelab, Self-hosting y NAS', slug: 'homelab-self-hosting-nas', description: 'Guías prácticas de servidores caseros, Docker, NAS, RAID y copias 3-2-1 probadas.' },
  },
  'automacao-residencial-local-sem-nuvem': {
    en: { name: 'Local Smart Home (Cloud-free)', slug: 'automacao-residencial-local-sem-nuvem', description: 'Cloud-free Home Assistant, Zigbee, Thread, and Matter guides that work offline.' },
    es: { name: 'Automatización Local sin Nube', slug: 'automacao-residencial-local-sem-nuvem', description: 'Guías de Home Assistant, Zigbee, Thread y Matter que siguen funcionando sin internet.' },
  },
  'seguranca-digital-pratica': {
    en: { name: 'Practical Digital Security', slug: 'seguranca-digital-pratica', description: 'Password managers, 2FA, passkeys, scam defense, and practical mobile recovery.' },
    es: { name: 'Seguridad Digital Práctica', slug: 'seguranca-digital-pratica', description: 'Gestores de contraseñas, 2FA, passkeys, defensa contra estafas y respaldo móvil.' },
  },
  'genealogia-historia-da-familia': {
    en: { name: 'Genealogy and Family History', slug: 'genealogia-historia-da-familia', description: 'Document-first methods for civil records, church books, immigration archives, and family trees.' },
    es: { name: 'Genealogía e Historia Familiar', slug: 'genealogia-historia-da-familia', description: 'Métodos documentales para registros civiles, libros parroquiales, inmigración y árboles genealógicos.' },
  },
  'reparo-domestico-manutencao-da-casa': {
    en: { name: 'Home Repair and Maintenance', slug: 'reparo-domestico-manutencao-da-casa', description: 'Safe step-by-step plumbing, painting, drilling, and household diagnostics with clear safety limits.' },
    es: { name: 'Reparación y Mantenimiento del Hogar', slug: 'reparo-domestico-manutencao-da-casa', description: 'Guías seguras de fontanería, pintura, herramientas y diagnóstico doméstico con límites claros.' },
  },
  'meliponicultura-abelhas-sem-ferrao': {
    en: { name: 'Stingless Beekeeping', slug: 'meliponicultura-abelhas-sem-ferrao', description: 'Responsible native stingless bee care, rational hives, management, and honey harvest.' },
    es: { name: 'Meliponicultura y Abejas sin Aguijón', slug: 'meliponicultura-abelhas-sem-ferrao', description: 'Cría responsable de abejas nativas sin aguijón, cajas racionales, manejo y cosecha.' },
  },
}

const cats = await payload.find({ collection: 'categories', locale: 'pt', limit: 20, overrideAccess: true })
for (const cat of cats.docs) {
  const trans = categoryTranslations[String(cat.slug)]
  if (!trans) continue
  for (const loc of ['en', 'es']) {
    await payload.update({
      collection: 'categories',
      id: cat.id,
      locale: loc,
      data: trans[loc],
      overrideAccess: true,
    })
  }
}

console.log('SYNC_COMPLETE:', { updated, preservedCleaned, totalProcessed: updated + preservedCleaned })
process.exit(0)
