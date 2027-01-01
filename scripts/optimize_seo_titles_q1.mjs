import { readFileSync } from 'node:fs'
import process from 'node:process'
import pg from 'pg'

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

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URI })

// Surgical title/meta optimizations for GSC top-impression articles + fixing literal LibreTranslate EN/ES errors.
// NEVER changes slugs so indexed URLs remain 100% intact.
const updates = [
  // GSC Top Potential (positions 7-13)
  {
    id: 1,
    locale: 'pt',
    seo_meta_title: 'O que é homelab e como começar do zero com seu PC atual',
    seo_meta_description: 'Entenda o que é homelab, o que dá para rodar em casa com seu computador atual e o passo a passo seguro para montar o primeiro servidor local.',
  },
  {
    id: 1,
    locale: 'en',
    title: 'What Is a Homelab? How to Start Using Your Current Computer',
    seo_meta_title: 'What Is a Homelab? Start With Your Current Computer',
    seo_meta_description: 'Learn what a homelab is, what you can self-host at home on your current PC, and the practical step-by-step path to build your first local server.',
  },
  {
    id: 16,
    locale: 'en',
    title: 'Birth, Marriage, and Death Certificates in Brazil: Online Request Guide',
    seo_meta_title: 'Brazilian Birth, Marriage & Death Certificates Online Guide',
    seo_meta_description: 'Where and how to request official Brazilian birth, marriage, and death certificates online via Registro Civil, state archives, and FamilySearch.',
  },
  {
    id: 19,
    locale: 'en',
    title: 'RAID 0, 1, 5, 6, and 10 Explained: Which Level Really Protects Your Files',
    seo_meta_title: 'RAID 0, 1, 5, 6 & 10 Explained: Which Protects Your Files',
    seo_meta_description: 'Compare RAID 0, 1, 5, 6, and 10 usable capacity, drive fault tolerance, and why RAID never replaces a real 3-2-1 backup. Includes calculator link.',
  },
  {
    id: 19,
    locale: 'es',
    title: 'RAID 0, 1, 5, 6 y 10 explicados: cuál protege tus archivos de verdad',
    seo_meta_title: 'RAID 0, 1, 5, 6 y 10 explicados: cuál protege tus datos',
    seo_meta_description: 'Compara capacidad útil, tolerancia a fallas en RAID 0, 1, 5, 6 y 10 y por qué el RAID no sustituye un respaldo 3-2-1 real.',
  },
  {
    id: 31,
    locale: 'en',
    title: 'Docker for Beginners: Build Your First Container in 30 Minutes',
    seo_meta_title: 'Docker for Beginners: First Container in 30 Minutes',
    seo_meta_description: 'Step-by-step Docker tutorial for beginners: install Docker, understand images vs containers, and run your first self-hosted service in 30 minutes.',
  },
  {
    id: 31,
    locale: 'es',
    title: 'Docker para principiantes: tu primer contenedor en 30 minutos',
    seo_meta_title: 'Docker para principiantes: primer contenedor en 30 minutos',
    seo_meta_description: 'Guía práctica de Docker desde cero: instalación, diferencia entre imagen y contenedor y cómo levantar tu primer servicio local en 30 minutos.',
  },
  {
    id: 55,
    locale: 'en',
    title: 'Pi-hole Whole-Network Ad Blocker: Step-by-Step Setup Guide',
    seo_meta_title: 'Pi-hole Whole-Network Setup: Block Ads & Trackers',
    seo_meta_description: 'Set up Pi-hole on your home network to block ads and trackers across every device, with DHCP/DNS configuration and realistic limitations.',
  },
  {
    id: 55,
    locale: 'es',
    title: 'Pi-hole en toda la red: bloquea anuncios y rastreadores paso a paso',
    seo_meta_title: 'Pi-hole en toda la red: guía paso a paso',
    seo_meta_description: 'Instala Pi-hole en tu red doméstica para bloquear anuncios y rastreadores en todos los dispositivos con configuración segura de DNS.',
  },
  {
    id: 64,
    locale: 'en',
    title: 'Church Records Before Civil Registry: Baptism, Marriage, and Burial Entries',
    seo_meta_title: 'Church Records Before Civil Registry: Genealogy Guide',
    seo_meta_description: 'How to locate and read historical parish baptism, marriage, and burial records before civil registration became mandatory.',
  },
  {
    id: 109,
    locale: 'en',
    title: 'Secure Remote Access to Your Homelab: WireGuard, Tailscale, and What Not to Expose',
    seo_meta_title: 'Secure Homelab Remote Access: WireGuard vs Tailscale',
    seo_meta_description: 'Access your homelab safely from anywhere using WireGuard or Tailscale without opening risky ports on your home router.',
  },
  {
    id: 139,
    locale: 'en',
    title: 'Unraid vs TrueNAS vs OpenMediaVault: Honest Home NAS Comparison',
    seo_meta_title: 'Unraid vs TrueNAS vs OpenMediaVault: Home NAS Guide',
    seo_meta_description: 'Compare Unraid, TrueNAS SCALE, and OpenMediaVault by hardware requirements, ZFS vs array flexibility, cost, and ease of maintenance.',
  },
  {
    id: 181,
    locale: 'en',
    title: 'AdGuard Home vs Pi-hole: Which Network Ad Blocker Should You Choose?',
    seo_meta_title: 'AdGuard Home vs Pi-hole: Which Ad Blocker to Choose',
    seo_meta_description: 'Direct comparison of AdGuard Home and Pi-hole for local DNS ad blocking, DoH/DoT encryption, resource usage, and ease of setup.',
  },
  {
    id: 181,
    locale: 'es',
    title: 'AdGuard Home vs Pi-hole: qué bloqueador de red elegir',
    seo_meta_title: 'AdGuard Home vs Pi-hole: comparativa práctica',
    seo_meta_description: 'Compara AdGuard Home y Pi-hole para bloquear anuncios en toda tu red local: DNS cifrado, consumo de recursos y facilidad de uso.',
  },

  // Literal LibreTranslate fixes on published EN/ES articles
  {
    id: 131,
    locale: 'en',
    title: 'Refrigerator, AC, and Range Hood: Cleaning That Cuts Power Bills and Breakdowns',
    seo_meta_title: 'Clean Fridge, AC & Range Hood to Cut Bills and Breakdowns',
  },
  {
    id: 131,
    locale: 'es',
    title: 'Refrigerador, aire acondicionado y campana extractora: limpieza que reduce consumo y averías',
    seo_meta_title: 'Limpieza de refrigerador, AC y campana: ahorra energía',
  },
  {
    id: 231,
    locale: 'en',
    title: 'Photo Privacy: The Built-in Location (EXIF) Data You Share Without Noticing',
    seo_meta_title: 'Photo Privacy: How to Strip Hidden EXIF Location Data',
  },
  {
    id: 231,
    locale: 'es',
    title: 'Privacidad en las fotos: la ubicación oculta (EXIF) que compartes sin darte cuenta',
    seo_meta_title: 'Privacidad en las fotos: borra la ubicación EXIF oculta',
  },
  {
    id: 291,
    locale: 'en',
    title: 'What to Do in the First 24 Hours After a Data Breach',
    seo_meta_title: 'First 24 Hours After a Data Breach: Step-by-Step Plan',
  },
  {
    id: 291,
    locale: 'es',
    title: 'Qué hacer en las primeras 24 horas tras una filtración de datos',
    seo_meta_title: 'Primeras 24 horas tras una filtración de datos: plan',
  },
  {
    id: 302,
    locale: 'en',
    title: 'WireGuard in Your Homelab: Self-Hosted VPN to Access Your Network Anywhere',
    seo_meta_title: 'WireGuard Homelab Setup: Self-Hosted Home VPN Guide',
  },
  {
    id: 302,
    locale: 'es',
    title: 'WireGuard en tu homelab: VPN propia para acceder a tu red desde cualquier lugar',
    seo_meta_title: 'WireGuard en tu homelab: VPN propia paso a paso',
  },
  {
    id: 304,
    locale: 'en',
    title: 'Fake Bank Employee Collecting Your Card: How the Scam Works',
    seo_meta_title: 'Fake Bank Card Pickup Scam: How It Works and Prevention',
  },
  {
    id: 304,
    locale: 'es',
    title: 'Falso empleado del banco recogiendo tu tarjeta: cómo funciona la estafa',
    seo_meta_title: 'Estafa del falso empleado bancario: cómo protegerte',
  },
  {
    id: 352,
    locale: 'en',
    title: 'Home EV Charger Setup: Power, Cable Gauge, and Electrical Panel',
    seo_meta_title: 'Home EV Charger Setup: Power, Cable & Electrical Panel',
  },
  {
    id: 365,
    locale: 'en',
    title: 'EV Charging in Condos: Rules, Submetering, and Fair Billing',
    seo_meta_title: 'Condo EV Charging: Rules, Submetering & Fair Billing',
  },

  // Literal LibreTranslate fixes on scheduled Feb 2027 drafts (articles_locales + _articles_v_locales)
  {
    id: 383,
    locale: 'es',
    title: 'Tomate en maceta: sol, riego regular y podredumbre apical en el fruto',
    seo_meta_title: 'Tomate en maceta: sol, riego y cómo evitar podredumbre',
  },
  {
    id: 434,
    locale: 'en',
    title: 'Bidet Sprayer and Toilet Seat: Simple Leak-Free Replacements',
    seo_meta_title: 'Replace Bidet Sprayer & Toilet Seat Without Leaks',
  },
  {
    id: 435,
    locale: 'en',
    title: 'Honey Super and Brood Box: When to Give Stingless Bees More Space',
    seo_meta_title: 'Stingless Bees: When to Add Brood Box and Honey Super',
  },
  {
    id: 437,
    locale: 'en',
    title: 'Silent Help Button for Seniors: Local Emergency Alert With No Monthly Fee',
    seo_meta_title: 'Silent Help Button for Seniors: Local Alert Without Fees',
  },
  {
    id: 437,
    locale: 'es',
    title: 'Botón de ayuda silencioso para mayores: alerta local sin mensualidad',
    seo_meta_title: 'Botón de ayuda silencioso para mayores sin mensualidad',
  },
  {
    id: 438,
    locale: 'en',
    title: 'Crypto Investment Group Scam: Guaranteed Profits and Blocked Withdrawals',
    seo_meta_title: 'Crypto Investment Group Scam: Blocked Withdrawals Guide',
  },
  {
    id: 438,
    locale: 'es',
    title: 'Estafa de grupo de inversión en cripto: ganancias prometidas y retiros bloqueados',
    seo_meta_title: 'Estafa de inversión en cripto: retiros siempre bloqueados',
  },
]

let updatedMain = 0
let updatedVersions = 0

for (const u of updates) {
  const sets = []
  const vals = []
  let idx = 1
  if (u.title) {
    sets.push(`title = $${idx++}`)
    vals.push(u.title)
  }
  if (u.seo_meta_title) {
    sets.push(`seo_meta_title = $${idx++}`)
    vals.push(u.seo_meta_title)
  }
  if (u.seo_meta_description) {
    sets.push(`seo_meta_description = $${idx++}`)
    vals.push(u.seo_meta_description)
  }
  if (!sets.length) continue

  vals.push(u.id, u.locale)
  const r1 = await pool.query(
    `UPDATE articles_locales SET ${sets.join(', ')} WHERE _parent_id = $${idx} AND _locale = $${idx + 1}`,
    vals,
  )
  updatedMain += r1.rowCount || 0

  // Also sync latest version in _articles_v_locales (important for scheduled drafts!)
  const vSets = []
  const vVals = []
  let vIdx = 1
  if (u.title) {
    vSets.push(`version_title = $${vIdx++}`)
    vVals.push(u.title)
  }
  if (u.seo_meta_title) {
    vSets.push(`version_seo_meta_title = $${vIdx++}`)
    vVals.push(u.seo_meta_title)
  }
  if (u.seo_meta_description) {
    vSets.push(`version_seo_meta_description = $${vIdx++}`)
    vVals.push(u.seo_meta_description)
  }
  vVals.push(u.id, u.locale)
  const r2 = await pool.query(
    `UPDATE _articles_v_locales vl
     SET ${vSets.join(', ')}
     FROM _articles_v v
     WHERE vl._parent_id = v.id AND v.parent_id = $${vIdx} AND vl._locale = $${vIdx + 1}`,
    vVals,
  )
  updatedVersions += r2.rowCount || 0
}

console.log('SEO_TITLES_OPTIMIZED:', { totalRules: updates.length, updatedMain, updatedVersions })
await pool.end()
