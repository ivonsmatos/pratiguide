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

const allGlossary = await payload.find({
  collection: 'glossary',
  limit: 200,
  pagination: false,
  depth: 0,
  select: { term: true },
  overrideAccess: true,
})
const glossaryIdByTerm = new Map(allGlossary.docs.map((g) => [String(g.term), g.id]))

function idsFor(terms) {
  return terms.map((t) => glossaryIdByTerm.get(t)).filter(Boolean)
}

function textNode(text, format = 0) {
  const clean = (format & 16) !== 0 ? text : text.replace(/\*\*/g, '')
  return { mode: 'normal', text: clean, type: 'text', style: '', detail: 0, format, version: 1 }
}

function linkNode(label, url) {
  return {
    type: 'link',
    version: 3,
    fields: { url, newTab: false, linkType: 'custom' },
    format: '',
    indent: 0,
    direction: null,
    children: [textNode(label)],
  }
}

function parseInline(line) {
  const nodes = []
  const pattern = /(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*\n]+)\*|`([^`]+)`)/g
  let lastIndex = 0
  let match
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(textNode(line.slice(lastIndex, match.index)))
    }
    if (match[2] && match[3]) {
      nodes.push(linkNode(match[2], match[3]))
    } else if (match[4]) {
      nodes.push(textNode(match[4], 1))
    } else if (match[5]) {
      nodes.push(textNode(match[5], 2))
    } else if (match[6]) {
      nodes.push(textNode(match[6], 16))
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < line.length) {
    nodes.push(textNode(line.slice(lastIndex)))
  }
  return nodes.length ? nodes : [textNode(line)]
}

function paragraph(line) {
  return {
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    children: parseInline(line),
    direction: null,
    textFormat: 0,
    textStyle: '',
  }
}

function heading(text, tag = 'h2') {
  return {
    tag,
    type: 'heading',
    format: '',
    indent: 0,
    version: 1,
    children: [textNode(text)],
    direction: null,
  }
}

function listNode(items, ordered = false) {
  return {
    type: 'list',
    listType: ordered ? 'number' : 'bullet',
    start: 1,
    tag: ordered ? 'ol' : 'ul',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    children: items.map((item, idx) => ({
      type: 'listitem',
      value: idx + 1,
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: parseInline(item),
    })),
  }
}

function richText(children) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children,
    },
  }
}

function isBullet(line) {
  return line.startsWith('- ') || line.startsWith('* ')
}

function parseMarkdownArticle(filePath, config) {
  const raw = readFileSync(filePath, 'utf8')
  if (raw.includes('\u2014')) {
    throw new Error(`Em-dash proibido encontrado em ${filePath}`)
  }

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : config.title

  const directMatch = raw.match(/\*\*(?:Resposta direta|Direct answer|Respuesta directa):\*\*\s*(.+)$/m)
  const directAnswer = directMatch ? directMatch[1].trim().replace(/\*\*/g, '') : ''

  const sections = new Map()
  const sectionOrder = []
  const parts = raw.split(/\r?\n##\s+/)
  for (let i = 1; i < parts.length; i++) {
    const firstNewline = parts[i].indexOf('\n')
    const secTitle = parts[i].slice(0, firstNewline).trim()
    const secBody = parts[i].slice(firstNewline + 1).trim()
    sections.set(secTitle, secBody)
    sectionOrder.push(secTitle)
  }

  const takeawaysRaw =
    sections.get('Pontos-chave') || sections.get('O essencial em quatro pontos') || sections.get('Key takeaways') || sections.get('Puntos clave') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw =
    sections.get('Perguntas frequentes (FAQ)') || sections.get('Perguntas frequentes') || sections.get('Frequently asked questions (FAQ)') || sections.get('Preguntas frecuentes (FAQ)') || ''
  const faqItems = []
  for (const block of faqRaw.split(/\r?\n###\s+/).filter(Boolean)) {
    const cleaned = block.replace(/^###\s+/, '')
    const nl = cleaned.indexOf('\n')
    if (nl === -1) continue
    const question = cleaned.slice(0, nl).trim().replace(/\*\*/g, '')
    const answer = cleaned
      .slice(nl + 1)
      .trim()
      .replace(/\r?\n+/g, ' ')
      .replace(/\*\*/g, '')
    faqItems.push({ question, answer })
  }

  const contentBlocks = []
  let currentNodes = []
  const flushRichText = () => {
    if (currentNodes.length) {
      contentBlocks.push({ blockType: 'richText', body: richText(currentNodes) })
      currentNodes = []
    }
  }

  const skipSections = new Set([
    'Pontos-chave',
    'O essencial em quatro pontos',
    'Perguntas frequentes (FAQ)',
    'Perguntas frequentes',
    'Fontes',
    'Fontes consultadas',
    'Próximo passo',
  ])

  for (const secTitle of sectionOrder) {
    if (skipSections.has(secTitle)) continue
    const body = sections.get(secTitle)
    currentNodes.push(heading(secTitle, 'h2'))
    const lines = body.split(/\r?\n/)
    let i = 0
    while (i < lines.length) {
      const line = lines[i].trim()
      if (!line) {
        i++
        continue
      }
      if (line.startsWith('```')) {
        const language = line.slice(3).trim() || 'bash'
        i++
        const codeLines = []
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        if (i < lines.length) i++
        flushRichText()
        contentBlocks.push({
          blockType: 'code',
          language,
          code: codeLines.join('\n').trim(),
        })
        continue
      }
      if (line.startsWith('### ')) {
        currentNodes.push(heading(line.slice(4).trim(), 'h3'))
        i++
        continue
      }
      if (line.startsWith('|')) {
        const tableLines = []
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i].trim())
          i++
        }
        const rows = tableLines
          .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
          .map((l) =>
            l
              .replace(/^\||\|$/g, '')
              .split('|')
              .map((cell) => cell.trim()),
          )
        if (rows.length >= 2) {
          const headers = rows[0].map((h) => h.replace(/\*\*/g, ''))
          const listItems = rows.slice(1).map((r) =>
            r
              .map((val, idx) =>
                idx === 0
                  ? `**${val.replace(/\*\*/g, '')}**`
                  : `${headers[idx]}: ${val.replace(/\*\*/g, '')}`,
              )
              .join(' | '),
          )
          currentNodes.push(listNode(listItems, false))
        }
        continue
      }
      if (isBullet(line)) {
        const items = []
        while (i < lines.length && isBullet(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+(?:\[[ xX]\]\s+)?/, ''))
          i++
        }
        currentNodes.push(listNode(items, false))
        continue
      }
      if (/^\d+\.\s+/.test(line)) {
        const items = []
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
          i++
        }
        currentNodes.push(listNode(items, true))
        continue
      }
      const paraLines = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !isBullet(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim())
        i++
      }
      if (paraLines.length) {
        currentNodes.push(paragraph(paraLines.join(' ')))
      }
    }
  }
  flushRichText()

  if (config.stepsBlock) {
    contentBlocks.push(config.stepsBlock)
  }

  contentBlocks.push({ blockType: 'faq', items: faqItems })
  contentBlocks.push({ blockType: 'sources', items: config.sources })

  const wordCount = raw.split(/\s+/).filter(Boolean).length
  if (wordCount < 1100) {
    throw new Error(`Artigo #${config.num} curto demais (${wordCount} palavras)`)
  }
  if (!directAnswer || takeaways.length < 3 || faqItems.length < 3) {
    throw new Error(
      `Artigo #${config.num} incompleto: directAnswer=${Boolean(directAnswer)} takeaways=${takeaways.length} faq=${faqItems.length}`,
    )
  }
  if (config.metaTitle.length > 60) {
    throw new Error(`Artigo #${config.num} metaTitle > 60 chars (${config.metaTitle.length})`)
  }
  if (config.metaDescription.length > 160) {
    throw new Error(`Artigo #${config.num} metaDescription > 160 chars (${config.metaDescription.length})`)
  }

  return {
    title,
    slug: config.slug,
    excerpt: config.metaDescription,
    publishedAt: config.publishedAt,
    lastFactCheckedAt: '2026-12-14',
    hasAffiliateLinks: false,
    entities: idsFor(config.terms),
    content: contentBlocks,
    seo: {
      metaTitle: config.metaTitle,
      metaDescription: config.metaDescription,
      noIndex: false,
    },
    answer: {
      targetQuestion: config.targetQuestion,
      directAnswer,
      keyTakeaways: takeaways,
      speakableSummary: directAnswer,
    },
    _status: 'published',
  }
}

const batch = [
  {
    "num": 356,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "marcenaria",
    "slug": "prateleira-que-nao-entorta-vao-espessura-e-fixacao-na-parede-certa",
    "file": "docs/artigos/356-prateleira-que-nao-entorta-vao-espessura-fixacao.md",
    "publishedAt": "2026-08-04T12:00:00.000Z",
    "metaTitle": "Prateleira que não entorta: vão e bucha certa | PratiGuide",
    "metaDescription": "Calcule o vão máximo seguro para MDF 15/18 mm, compensado e madeira maciça e escolha a bucha certa para tijolo furado, drywall ou concreto.",
    "targetQuestion": "Qual distância máxima entre suportes e qual bucha de parede usar para instalar uma prateleira que não entorta nem solta?",
    "terms": [
      "ferramentas básicas",
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "The Sagulator: Shelf Sag Calculator & Structural Wood Reference",
        "url": "https://woodbin.com/calcs/sagulator/",
        "publisher": "WoodBin / Sagulator"
      },
      {
        "title": "Fischer Fixações: Guia Técnico de Buchas para Alvenaria, Tijolo Oco e Drywall",
        "url": "https://www.fischerbrasil.com.br/",
        "publisher": "Fischer Brasil"
      }
    ]
  },
  {
    "num": 357,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "horta-produtiva",
    "slug": "composteira-sem-cheiro-verde-marrom-umidade-e-o-erro-que-atrai-mosca",
    "file": "docs/artigos/357-composteira-sem-cheiro-verde-marrom-umidade.md",
    "publishedAt": "2026-08-11T12:00:00.000Z",
    "metaTitle": "Composteira sem cheiro nem moscas em casa | PratiGuide",
    "metaDescription": "Equilibre matéria verde e marrom (2:1), controle a umidade no teste da esponja e evite mau cheiro e mosquinhas na composteira doméstica ou minhocário.",
    "targetQuestion": "Como manter uma composteira doméstica ou minhocário sem mau cheiro e sem atrair moscas em casa ou apartamento?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Embrapa: Manual de Compostagem Doméstica e Vermicompostagem",
        "url": "https://www.embrapa.br/",
        "publisher": "Embrapa"
      }
    ]
  },
  {
    "num": 358,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "pets-pratico",
    "slug": "viajar-com-pet-de-carro-caixa-parada-agua-e-documento",
    "file": "docs/artigos/358-viajar-com-pet-de-carro-caixa-parada-agua-documento.md",
    "publishedAt": "2026-08-18T12:00:00.000Z",
    "metaTitle": "Viajar com pet de carro: caixa, lei e parada | PratiGuide",
    "metaDescription": "Viaje de carro com cachorro ou gato no Brasil com segurança: regras do CTB, caixa rígida vs. cinto peitoral, paradas, água, vacinas e limite veterinário.",
    "targetQuestion": "Como transportar cachorro ou gato de carro dentro da lei brasileira (CTB) com segurança, paradas e documentos em dia?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Código de Trânsito Brasileiro (Lei 9.503/1997): Artigos 169, 235 e 252",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "MAPA: Orientações sobre Trânsito Nacional e Internacional de Cães e Gatos",
        "url": "https://www.gov.br/agricultura/pt-br",
        "publisher": "Ministério da Agricultura / Brasil"
      },
      {
        "title": "Center for Pet Safety: Crash Testing & Pet Travel Harness Guidance",
        "url": "https://www.centerforpetsafety.org/",
        "publisher": "Center for Pet Safety"
      }
    ]
  },
  {
    "num": 359,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "bicicleta-e-ar-livre",
    "slug": "pressao-do-pneu-da-bicicleta-conforto-velocidade-e-furo-por-mordida",
    "file": "docs/artigos/359-pressao-pneu-bicicleta-conforto-velocidade-mordida.md",
    "publishedAt": "2026-08-25T12:00:00.000Z",
    "metaTitle": "Pressão do pneu da bicicleta: tabela em PSI | PratiGuide",
    "metaDescription": "Acerte a pressão em PSI do pneu da bicicleta (speed, urbana, MTB) conforme seu peso e largura para ganhar conforto, velocidade e evitar furo snakebite.",
    "targetQuestion": "Qual é a pressão certa em PSI para pneus de bicicleta conforme largura e peso para evitar furo por mordida e ganhar conforto?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "SRAM / AXS Tire Pressure Guide: Width, Rider Weight & Surface Optimization",
        "url": "https://axs.sram.com/guides/tire/pressure",
        "publisher": "SRAM"
      },
      {
        "title": "Schwalbe Technical Info: Air Pressure & Rolling Resistance",
        "url": "https://www.schwalbe.com/en/technology-faq/tire-pressure/",
        "publisher": "Schwalbe"
      }
    ]
  },
  {
    "num": 360,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "foto-e-video-com-celular",
    "slug": "digitalizar-foto-antiga-com-celular-sem-reflexo-e-sem-perder-o-original",
    "file": "docs/artigos/360-digitalizar-foto-antiga-celular-sem-reflexo-original.md",
    "publishedAt": "2026-09-01T12:00:00.000Z",
    "metaTitle": "Digitalizar foto antiga com celular sem reflexo",
    "metaDescription": "Digitalize álbuns de fotos antigas com o celular sem reflexo de luz, preservando os originais, registrando o verso e organizando com backup 3-2-1.",
    "targetQuestion": "Como digitalizar fotos antigas de papel usando o celular sem reflexo de lâmpada e sem danificar o original?",
    "terms": [
      "backup 3-2-1",
      "privacidade"
    ],
    "sources": [
      {
        "title": "Library of Congress: Care, Handling, and Storage of Photographs",
        "url": "https://www.loc.gov/preservation/care/photo.html",
        "publisher": "Library of Congress"
      }
    ]
  },
  {
    "num": 361,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "audio-em-casa-e-vinil",
    "slug": "caixa-de-som-na-sala-posicao-distancia-da-parede-e-tamanho-do-ambiente",
    "file": "docs/artigos/361-caixa-de-som-na-sala-posicao-distancia-parede.md",
    "publishedAt": "2026-09-08T12:00:00.000Z",
    "metaTitle": "Caixa de som na sala: posição e distância | PratiGuide",
    "metaDescription": "Melhore o som da sala sem gastar nada: triângulo equilátero, altura do tweeter, distância da parede para duto bass reflex e ajustes simples de acústica.",
    "targetQuestion": "Qual é a posição ideal e a distância da parede para colocar caixas de som estéreo na sala e melhorar vozes e graves?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Genelec Monitor Setup Guide: Room Placement, Wall Distance & Acoustics",
        "url": "https://www.genelec.com/monitor-placement",
        "publisher": "Genelec"
      }
    ]
  }
]

const authors = await payload.find({
  collection: 'authors',
  limit: 1,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
if (!authors.docs[0]) throw new Error('Nenhum autor existe no CMS')
const authorId = authors.docs[0].id

const categories = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 50,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const categoryIdBySlug = new Map(categories.docs.map((c) => [String(c.slug), c.id]))

for (const item of batch) {
  const loc = item.originLocale || 'pt'
  const data = parseMarkdownArticle(item.file, item)
  const categoryId = categoryIdBySlug.get(item.categorySlug)
  if (!categoryId) throw new Error('Categoria não encontrada: ' + item.categorySlug)

  const found = await payload.find({
    collection: 'articles',
    locale: loc,
    draft: true,
    where: { id: { equals: item.num } },
    limit: 1,
    depth: 0,
    select: { id: true },
    overrideAccess: true,
  })

  const payloadData = {
    _status: 'published',
    manualPublishOnly: false,
    originLocale: loc,
    localOnly: Boolean(item.localOnly),
    ...data,
    slug: item.slug,
    category: categoryId,
    author: authorId,
  }

  let result
  if (found.docs[0]) {
    result = await payload.update({
      collection: 'articles',
      id: found.docs[0].id,
      locale: loc,
      data: payloadData,
      draft: false,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  } else {
    result = await payload.create({
      collection: 'articles',
      locale: loc,
      data: payloadData,
      draft: false,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  }

  console.log('ARTICLE_PUBLISHED_RETRO:', {
    num: item.num,
    id: result.id,
    locale: loc,
    localOnly: Boolean(item.localOnly),
    slug: result.slug,
    publishedAt: result.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
    action: found.docs[0] ? 'updated' : 'created',
  })
}

process.exit(0)
