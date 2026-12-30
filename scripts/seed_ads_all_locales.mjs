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

function houseUrl(locale, campaign) {
  return `${CONTACT_PATH[locale]}?utm_source=pratiguide&utm_medium=banner&utm_campaign=${campaign}`
}

const ads = [
  // External advertisers (keep current creatives and destinations across PT/EN/ES)
  {
    name: 'Scaledata - Home Topo (A1 - 970x90)',
    position: 'home-top',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/scaledata-970x90.png',
    linkUrl: 'https://scaledata.com.br/',
    altText: 'Scaledata: Sua empresa pronta para agentes de IA? Diagnóstico gratuito',
    openInNewTab: true,
    showLabel: true,
  },
  {
    name: 'EcoMed - Home Meio Superior (A2 - 970x90)',
    position: 'home-mid-1',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/ecomed-970x90.png',
    linkUrl: 'https://ecomed.eco.br/',
    altText: 'EcoMed: Remédio vencido não vai pro lixo. Encontre o ponto de coleta perto de você.',
    openInNewTab: true,
    showLabel: true,
  },
  {
    name: 'EstoqueCond - Sidebar Retângulo (A3 - 300x250)',
    position: 'sidebar-top',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/estoquecond-300x250.png',
    linkUrl: 'https://estoquecond.com.br/',
    altText: 'EstoqueCond: Venda para condomínios da sua região. Cadastrar grátis.',
    openInNewTab: true,
    showLabel: true,
  },
  {
    name: 'EstoqueCond - Sidebar Arranha-céu (A4 - 300x600)',
    position: 'sidebar-bottom',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/estoquecond-300x600.png',
    linkUrl: 'https://estoquecond.com.br/',
    altText: 'EstoqueCond: O prédio organizado por R$ 0/mês. Testar grátis.',
    openInNewTab: true,
    showLabel: true,
  },
  {
    name: 'Scaledata - Artigo Meio do Texto (A5 - 728x90)',
    position: 'article-in-content',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/scaledata-728x90.png',
    linkUrl: 'https://scaledata.com.br/',
    altText: 'Scaledata: Sua empresa pronta para agentes de IA? IA privada com governança.',
    openInNewTab: true,
    showLabel: true,
  },
  {
    name: 'EcoMed - Artigo Final do Texto (A8 - 728x90)',
    position: 'article-end',
    locale: 'all',
    priority: 20,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/ecomed-728x90.png',
    linkUrl: 'https://ecomed.eco.br/',
    altText: 'EcoMed: Remédio vencido não vai pro lixo. Conhecer o projeto.',
    openInNewTab: true,
    showLabel: true,
  },

  // PratiGuide House Ads - PT (new blue brand identity)
  {
    name: 'PratiGuide PT - Home Entre Editorias (A6 - 970x90)',
    position: 'home-mid-2',
    locale: 'pt',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a6-anuncie-pratiguide-pt-970x90.png',
    linkUrl: houseUrl('pt', 'a6-home-editorias-pt'),
    altText: 'Anuncie no PratiGuide: sua marca onde a pessoa resolve. Anunciar aqui.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide PT - Home Inferior (A7 - 970x90)',
    position: 'home-bottom',
    locale: 'pt',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a7-anuncie-pratiguide-pt-970x90.png',
    linkUrl: houseUrl('pt', 'a7-home-inferior-pt'),
    altText: 'Anuncie no PratiGuide: este espaço pode ser seu, em 3 idiomas. Quero anunciar.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide PT Reserva - Sidebar (A3 - 300x250)',
    position: 'sidebar-top',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-pt-300x250.png',
    linkUrl: houseUrl('pt', 'a3-sidebar-pt'),
    altText: 'Anuncie no PratiGuide: guias práticos em português, inglês e espanhol. Entre em contato.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide PT Reserva - Artigo Meio (A5 - 728x90)',
    position: 'article-in-content',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-pt-728x90.png',
    linkUrl: houseUrl('pt', 'a5-artigo-meio-pt'),
    altText: 'Anuncie no PratiGuide: guias práticos em português, inglês e espanhol. Entre em contato.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide PT Reserva - Artigo Final (A8 - 728x90)',
    position: 'article-end',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a8-anuncie-pratiguide-pt-728x90.png',
    linkUrl: houseUrl('pt', 'a8-artigo-final-pt'),
    altText: 'Anuncie no PratiGuide: alcance quem está resolvendo em casa. Entre em contato.',
    openInNewTab: false,
    showLabel: true,
  },

  // PratiGuide House Ads - EN (new blue brand identity)
  {
    name: 'PratiGuide EN - Home Mid 2 (A6 - 970x90)',
    position: 'home-mid-2',
    locale: 'en',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a6-anuncie-pratiguide-en-970x90.png',
    linkUrl: houseUrl('en', 'a6-home-editorias-en'),
    altText: 'Advertise on PratiGuide: get in touch',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide EN - Home Bottom (A7 - 970x90)',
    position: 'home-bottom',
    locale: 'en',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a7-anuncie-pratiguide-en-970x90.png',
    linkUrl: houseUrl('en', 'a7-home-bottom-en'),
    altText: 'Advertise on PratiGuide: get in touch',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide EN Fallback - Sidebar (A3 - 300x250)',
    position: 'sidebar-top',
    locale: 'en',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-en-300x250.png',
    linkUrl: houseUrl('en', 'a3-sidebar-en'),
    altText: 'Advertise on PratiGuide: get in touch',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide EN Fallback - Article Mid (A5 - 728x90)',
    position: 'article-in-content',
    locale: 'en',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-en-728x90.png',
    linkUrl: houseUrl('en', 'a5-article-mid-en'),
    altText: 'Advertise on PratiGuide: get in touch',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide EN Fallback - Article End (A8 - 728x90)',
    position: 'article-end',
    locale: 'en',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a8-anuncie-pratiguide-en-728x90.png',
    linkUrl: houseUrl('en', 'a8-article-end-en'),
    altText: 'Advertise on PratiGuide: get in touch',
    openInNewTab: false,
    showLabel: true,
  },

  // PratiGuide House Ads - ES (new blue brand identity)
  {
    name: 'PratiGuide ES - Home Mid 2 (A6 - 970x90)',
    position: 'home-mid-2',
    locale: 'es',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a6-anuncie-pratiguide-es-970x90.png',
    linkUrl: houseUrl('es', 'a6-home-editorias-es'),
    altText: 'Anúnciate en PratiGuide: contáctanos',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide ES - Home Bottom (A7 - 970x90)',
    position: 'home-bottom',
    locale: 'es',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a7-anuncie-pratiguide-es-970x90.png',
    linkUrl: houseUrl('es', 'a7-home-bottom-es'),
    altText: 'Anúnciate en PratiGuide: contáctanos',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide ES Fallback - Sidebar (A3 - 300x250)',
    position: 'sidebar-top',
    locale: 'es',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-es-300x250.png',
    linkUrl: houseUrl('es', 'a3-sidebar-es'),
    altText: 'Anúnciate en PratiGuide: contáctanos',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide ES Fallback - Article Mid (A5 - 728x90)',
    position: 'article-in-content',
    locale: 'es',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a5-anuncie-pratiguide-es-728x90.png',
    linkUrl: houseUrl('es', 'a5-article-mid-es'),
    altText: 'Anúnciate en PratiGuide: contáctanos',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide ES Fallback - Article End (A8 - 728x90)',
    position: 'article-end',
    locale: 'es',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/a8-anuncie-pratiguide-es-728x90.png',
    linkUrl: houseUrl('es', 'a8-article-end-es'),
    altText: 'Anúnciate en PratiGuide: contáctanos',
    openInNewTab: false,
    showLabel: true,
  },
]

// Delete existing ads cleanly and insert fresh set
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
