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
    "num": 368,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "impressao-3d",
    "slug": "imprimir-peca-de-reposicao-que-quebrou-em-casa-medir-modelar-e-testar",
    "file": "docs/artigos/368-imprimir-peca-reposicao-quebrou-medir-modelar.md",
    "publishedAt": "2026-10-27T12:00:00.000Z",
    "metaTitle": "Imprimir peça de reposição em 3D em casa | PratiGuide",
    "metaDescription": "Aprenda a medir com paquímetro, aplicar folga (0,2–0,4 mm), modelar, fazer teste de encaixe de 5 minutos e imprimir peças de reposição resistentes.",
    "targetQuestion": "Como medir, modelar e imprimir em 3D uma peça de reposição que quebrou em casa para que ela encaixe e não quebre?",
    "terms": [
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Prusa Knowledge Base: Design Rules & Tolerances for 3D Printing",
        "url": "https://help.prusa3d.com/",
        "publisher": "Prusa Research"
      },
      {
        "title": "Printables: Community 3D Replacement Parts Library",
        "url": "https://www.printables.com/",
        "publisher": "Printables"
      }
    ]
  },
  {
    "num": 369,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "marcenaria",
    "slug": "consertar-movel-bambo-cola-parafuso-cavilha-e-quando-desmontar",
    "file": "docs/artigos/369-consertar-movel-bambo-cola-parafuso-cavilha.md",
    "publishedAt": "2026-11-03T12:00:00.000Z",
    "metaTitle": "Consertar móvel bambo: cola, cavilha e fundo | PratiGuide",
    "metaDescription": "Recupere cadeiras, mesas e estantes bambos em casa: quando desmontar e raspar cola velha, como refazer furo espanado em MDF com cavilha e travar o fundo.",
    "targetQuestion": "Como consertar cadeira, mesa ou estante bamba de madeira ou MDF usando cola PVA, cavilha e reforço de fundo?",
    "terms": [
      "ferramentas básicas",
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Titebond Wood Glues: Application & Clamping Technical Guide",
        "url": "https://www.titebond.com/",
        "publisher": "Titebond / Franklin International"
      }
    ]
  },
  {
    "num": 370,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "horta-produtiva",
    "slug": "minhocario-em-apartamento-montar-alimentar-e-colher-humus-sem-drama",
    "file": "docs/artigos/370-minhocario-em-apartamento-montar-alimentar-humus.md",
    "publishedAt": "2026-11-10T12:00:00.000Z",
    "metaTitle": "Minhocário em apartamento: montar e colher | PratiGuide",
    "metaDescription": "Monte e mantenha um minhocário (vermicomposteira) em apartamento sem cheiro nem moscas: 3 caixas, cardápio das minhocas californianas e colheita fácil.",
    "targetQuestion": "Como montar, alimentar e colher húmus em um minhocário de apartamento sem mau cheiro e sem fugas de minhocas?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Embrapa: Vermicompostagem e Produção Doméstica de Húmus de Minhoca",
        "url": "https://www.embrapa.br/",
        "publisher": "Embrapa"
      }
    ]
  },
  {
    "num": 371,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "pets-pratico",
    "slug": "rotina-de-pet-em-apartamento-passeio-brincadeira-e-solidao-sem-culpa",
    "file": "docs/artigos/371-rotina-pet-apartamento-passeio-brincadeira-solidao.md",
    "publishedAt": "2026-11-17T12:00:00.000Z",
    "metaTitle": "Rotina de pet em apartamento sem culpa | PratiGuide",
    "metaDescription": "Organize passeios de farejar, enriquecimento alimentar, gatificação vertical e saídas tranquilas para cães e gatos em apartamento, com limite veterinário.",
    "targetQuestion": "Como organizar passeios, brincadeiras e enriquecimento ambiental para cães e gatos viverem bem em apartamento mesmo passando horas sozinhos?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "International Cat Care: Indoor Cats & Environmental Enrichment Guidelines",
        "url": "https://icatcare.org/",
        "publisher": "International Cat Care"
      },
      {
        "title": "AVSAB: Position Statements on Humane Dog Training & Behavior",
        "url": "https://avsab.org/",
        "publisher": "American Veterinary Society of Animal Behavior"
      }
    ]
  },
  {
    "num": 372,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "bicicleta-e-ar-livre",
    "slug": "bike-para-ir-ao-trabalho-roupa-mochila-cadeado-e-plano-de-chuva",
    "file": "docs/artigos/372-bike-para-ir-ao-trabalho-roupa-mochila-cadeado.md",
    "publishedAt": "2026-11-24T12:00:00.000Z",
    "metaTitle": "Bike para ir ao trabalho: guia completo | PratiGuide",
    "metaDescription": "Vá trabalhar de bicicleta sem chegar suado: bagageiro com alforje, troca de camisa, trava U-Lock de aço temperado, luzes do CTB e plano de chuva.",
    "targetQuestion": "Como ir trabalhar de bicicleta sem chegar suado, como trancar com segurança usando U-Lock e o que fazer em dias de chuva?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Código de Trânsito Brasileiro (Lei 9.503/1997): Artigo 105 (Equipamentos Obrigatórios de Bicicletas)",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 373,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "foto-e-video-com-celular",
    "slug": "video-curto-sem-tremer-apoio-luz-e-audio-que-da-para-entender",
    "file": "docs/artigos/373-video-curto-sem-tremer-apoio-luz-audio.md",
    "publishedAt": "2026-12-01T12:00:00.000Z",
    "metaTitle": "Vídeo curto com celular sem tremer e áudio bom",
    "metaDescription": "Melhore seus vídeos curtos com celular em 5 minutos: áudio limpo sem eco, apoio estável, luz de janela com exposição travada e configuração 1080p 30 fps.",
    "targetQuestion": "Como gravar vídeos curtos com celular sem tremer, com luz limpa e áudio claro sem gastar caro em equipamentos?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Cambridge in Colour: Practical Lighting & Stabilization Fundamentals",
        "url": "https://www.cambridgeincolour.com/tutorials.htm",
        "publisher": "Cambridge in Colour"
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
