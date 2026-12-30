import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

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
if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI
    .replace('@db:', '@127.0.0.1:')
    .replace('@postgres:', '@127.0.0.1:')
}

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

const startsAt = '2026-12-28T00:00:00.000Z'

const CONTACT_PATH = {
  pt: 'https://pratiguide.com/pt/contato',
  en: 'https://pratiguide.com/en/contact',
  es: 'https://pratiguide.com/es/contacto',
}

const HOUSE_ALT = {
  pt: 'Anuncie no PratiGuide: entrar em contato',
  en: 'Advertise on PratiGuide: get in touch',
  es: 'Anúnciate en PratiGuide: contáctanos',
}

const ads = [
  // A1 - Home Topo: Scaledata (all locales per spec: brand slots A1-A4 show PT brand creatives across PT/EN/ES)
  {
    name: 'Scaledata - Home Topo (A1)',
    position: 'home-top',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/scaledata-970x90.png',
    mobileImageUrl: '/ads/scaledata-300x100.png',
    linkUrl: 'https://scaledata.com.br/',
    altText: 'Scaledata: agentes de IA e automação com governança, diagnóstico gratuito',
    openInNewTab: true,
    showLabel: true,
  },
  // A2 - Home Entre Seções: EcoMed (.eco.br)
  {
    name: 'EcoMed - Home Entre Seções (A2)',
    position: 'home-mid-1',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/ecomed-970x90.png',
    mobileImageUrl: '/ads/ecomed-300x100.png',
    linkUrl: 'https://ecomed.eco.br/',
    altText: 'EcoMed: remédio vencido não vai pro lixo, encontre o ponto de coleta',
    openInNewTab: true,
    showLabel: true,
  },
  // A3 - Sidebar Retângulo: EstoqueCond Fornecedores
  {
    name: 'EstoqueCond Fornecedores - Sidebar Retângulo (A3)',
    position: 'sidebar-top',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/estoquecond-fornecedores-300x250.png',
    mobileImageUrl: '/ads/estoquecond-fornecedores-300x250.png',
    linkUrl: 'https://estoquecond.com.br/',
    altText: 'EstoqueCond: venda para condomínios da sua região, cadastrar grátis',
    openInNewTab: true,
    showLabel: true,
  },
  // A4 - Sidebar Arranha-céu: EstoqueCond Síndicos
  {
    name: 'EstoqueCond Síndicos - Sidebar Arranha-céu (A4)',
    position: 'sidebar-bottom',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/estoquecond-sindicos-300x600.png',
    mobileImageUrl: '/ads/estoquecond-sindicos-300x250.png',
    linkUrl: 'https://estoquecond.com.br/',
    altText: 'EstoqueCond: o prédio organizado por R$ 0/mês, testar grátis',
    openInNewTab: true,
    showLabel: true,
  },

  // A5, A6, A7, A8: House PratiGuide creatives in each locale (PT, EN, ES) + fallbacks for A1-A4
  ...(['pt', 'en', 'es']).flatMap((loc) => [
    {
      name: `PratiGuide ${loc.toUpperCase()} - Artigo Meio (A5)`,
      position: 'article-in-content',
      locale: loc,
      priority: 15,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-728x90.png`,
      mobileImageUrl: `/ads/anuncie-pratiguide-${loc}-300x250.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} - Home Entre Editorias (A6)`,
      position: 'home-mid-2',
      locale: loc,
      priority: 15,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-970x90.png`,
      mobileImageUrl: loc === 'en' ? `/ads/anuncie-pratiguide-en-300x200.png` : `/ads/anuncie-pratiguide-${loc}-300x100.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} - Home Seção Inferior (A7)`,
      position: 'home-bottom',
      locale: loc,
      priority: 15,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-970x90.png`,
      mobileImageUrl: loc === 'en' ? `/ads/anuncie-pratiguide-en-300x200.png` : `/ads/anuncie-pratiguide-${loc}-300x100.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} - Artigo Final (A8)`,
      position: 'article-end',
      locale: loc,
      priority: 15,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-728x90.png`,
      mobileImageUrl: `/ads/anuncie-pratiguide-${loc}-300x250.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    // Fallbacks (priority 5) for A1-A4 so no slot can ever be empty if a brand pauses
    {
      name: `PratiGuide ${loc.toUpperCase()} Fallback - Home Topo (A1)`,
      position: 'home-top',
      locale: loc,
      priority: 5,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-970x90.png`,
      mobileImageUrl: loc === 'en' ? `/ads/anuncie-pratiguide-en-300x200.png` : `/ads/anuncie-pratiguide-${loc}-300x100.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} Fallback - Home Meio (A2)`,
      position: 'home-mid-1',
      locale: loc,
      priority: 5,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-970x90.png`,
      mobileImageUrl: loc === 'en' ? `/ads/anuncie-pratiguide-en-300x200.png` : `/ads/anuncie-pratiguide-${loc}-300x100.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} Fallback - Sidebar (A3)`,
      position: 'sidebar-top',
      locale: loc,
      priority: 5,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-300x250.png`,
      mobileImageUrl: `/ads/anuncie-pratiguide-${loc}-300x250.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
    {
      name: `PratiGuide ${loc.toUpperCase()} Fallback - Sidebar Sky (A4)`,
      position: 'sidebar-bottom',
      locale: loc,
      priority: 5,
      active: true,
      startsAt,
      endsAt: null,
      creativeType: 'image',
      imageUrl: `/ads/anuncie-pratiguide-${loc}-300x600.png`,
      mobileImageUrl: `/ads/anuncie-pratiguide-${loc}-300x250.png`,
      linkUrl: CONTACT_PATH[loc],
      altText: HOUSE_ALT[loc],
      openInNewTab: false,
      showLabel: true,
    },
  ]),
]

const existing = await payload.find({
  collection: 'ads',
  limit: 200,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
for (const doc of existing.docs) {
  await payload.delete({
    collection: 'ads',
    id: doc.id,
    overrideAccess: true,
  })
}

for (const ad of ads) {
  const created = await payload.create({
    collection: 'ads',
    data: ad,
    overrideAccess: true,
  })
  console.log('AD_SEEDED:', { id: created.id, pos: ad.position, loc: ad.locale, prio: ad.priority, img: ad.imageUrl })
}

console.log('TOTAL_ADS_SEEDED:', ads.length)
process.exit(0)
