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

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

const startsAt = '2026-12-28T00:00:00.000Z'

const ads = [
  {
    name: 'Scaledata - Home Topo (A1 - 970x90)',
    position: 'home-top',
    locale: 'pt',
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
    locale: 'pt',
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
    locale: 'pt',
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
    locale: 'pt',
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
    locale: 'pt',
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
    name: 'PratiGuide - Home Entre Editorias (A6 - 970x90)',
    position: 'home-mid-2',
    locale: 'pt',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/pratiguide-marca-970x90.png',
    linkUrl: 'https://pratiguide.com/pt/contato',
    altText: 'PratiGuide: Sua marca onde a pessoa resolve. Anuncie nos guias e ferramentas.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide - Home Inferior (A7 - 970x90)',
    position: 'home-bottom',
    locale: 'pt',
    priority: 10,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/pratiguide-espaco-970x90.png',
    linkUrl: 'https://pratiguide.com/pt/contato',
    altText: 'PratiGuide: Este espaço pode ser seu. Publicidade no PratiGuide em 3 idiomas.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'EcoMed - Artigo Final do Texto (A8 - 728x90)',
    position: 'article-end',
    locale: 'pt',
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
  // Standby / Reserva PratiGuide (prioridade menor, prontos para ativar se pausar algum parceiro)
  {
    name: 'PratiGuide Reserva - Sidebar (A3 - 300x250)',
    position: 'sidebar-top',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/pratiguide-anuncie-300x250.png',
    linkUrl: 'https://pratiguide.com/pt/contato',
    altText: 'Anuncie no PratiGuide: Guias práticos em português, inglês e espanhol.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide Reserva - Artigo Meio (A5 - 728x90)',
    position: 'article-in-content',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/pratiguide-anuncie-728x90.png',
    linkUrl: 'https://pratiguide.com/pt/contato',
    altText: 'Anuncie no PratiGuide: Falar com a gente.',
    openInNewTab: false,
    showLabel: true,
  },
  {
    name: 'PratiGuide Reserva - Artigo Final (A8 - 728x90)',
    position: 'article-end',
    locale: 'pt',
    priority: 5,
    active: true,
    startsAt,
    endsAt: null,
    creativeType: 'image',
    imageUrl: '/ads/pratiguide-alcance-728x90.png',
    linkUrl: 'https://pratiguide.com/pt/contato',
    altText: 'Anuncie no PratiGuide: Alcance quem está resolvendo em casa.',
    openInNewTab: false,
    showLabel: true,
  },
]

for (const ad of ads) {
  const existing = await payload.find({
    collection: 'ads',
    where: { name: { equals: ad.name } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    await payload.update({
      collection: 'ads',
      id: existing.docs[0].id,
      data: ad,
      overrideAccess: true,
    })
    console.log('UPDATED_AD:', ad.position, ad.name)
  } else {
    await payload.create({
      collection: 'ads',
      data: ad,
      overrideAccess: true,
    })
    console.log('CREATED_AD:', ad.position, ad.name)
  }
}

process.exit(0)
