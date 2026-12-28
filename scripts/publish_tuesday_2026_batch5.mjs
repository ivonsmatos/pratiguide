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
    "num": 350,
    "originLocale": "en",
    "localOnly": true,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "frozen-pipe-burst-shut-off-the-water-first-then-thaw-safely",
    "file": "docs/artigos/350-frozen-pipe-burst-shut-off-water-thaw-safely.md",
    "publishedAt": "2026-06-23T12:00:00.000Z",
    "metaTitle": "Frozen Pipe Burst: Shut Off Water & Thaw Safely",
    "metaDescription": "Step-by-step emergency response for a frozen or burst pipe: shut off the main water valve first, thaw safely without open flames, and prevent mold.",
    "targetQuestion": "What should you do first when a frozen pipe bursts and how do you thaw a frozen pipe safely without starting a fire?",
    "terms": [],
    "sources": [
      {
        "title": "American Red Cross: Preventing and Thawing Frozen Pipes",
        "url": "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/winter-storm/frozen-pipes.html",
        "publisher": "American Red Cross"
      },
      {
        "title": "IBHS: Frozen Pipes Prevention and Recovery Guidance",
        "url": "https://ibhs.org/winter-weather/",
        "publisher": "Insurance Institute for Business & Home Safety"
      },
      {
        "title": "US EPA / FEMA: Mold Remediation After Water Damage",
        "url": "https://www.epa.gov/mold",
        "publisher": "US EPA"
      }
    ]
  },
  {
    "num": 351,
    "originLocale": "es",
    "localOnly": true,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "persianas-y-toldos-contra-la-ola-de-calor-bajar-la-temperatura-sin-aire",
    "file": "docs/artigos/351-persianas-y-toldos-contra-la-ola-de-calor.md",
    "publishedAt": "2026-06-30T12:00:00.000Z",
    "metaTitle": "Persianas y toldos contra la ola de calor | PratiGuide",
    "metaDescription": "Reduce entre 3 y 6 °C la temperatura de tu piso en España sin aire acondicionado bloqueando el sol por el exterior con persianas, toldos y ventilación.",
    "targetQuestion": "¿Cómo bajar la temperatura de un piso en una ola de calor usando persianas exteriores, toldos y ventilación nocturna?",
    "terms": [],
    "sources": [
      {
        "title": "IDAE: Guía práctica de la energía y protección solar en viviendas",
        "url": "https://www.idae.es/",
        "publisher": "IDAE / Gobierno de España"
      },
      {
        "title": "Código Técnico de la Edificación (CTE DB-HE): Control solar en edificios",
        "url": "https://www.codigotecnico.org/",
        "publisher": "Ministerio de Vivienda / España"
      },
      {
        "title": "BOE: Ley 49/1960 sobre Propiedad Horizontal (LPH)",
        "url": "https://www.boe.es/buscar/act.php?id=BOE-A-1960-10906",
        "publisher": "BOE España"
      }
    ]
  },
  {
    "num": 352,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "mobilidade-eletrica",
    "slug": "carregador-residencial-para-carro-eletrico-potencia-cabo-e-quadro-eletrico",
    "file": "docs/artigos/352-carregador-residencial-carro-eletrico-potencia-quadro.md",
    "publishedAt": "2026-07-07T12:00:00.000Z",
    "metaTitle": "Carregador residencial de carro elétrico | PratiGuide",
    "metaDescription": "Compare wallbox 7,4 kW, 11 kW e portátil no Brasil (2026): bitola do cabo, quadro elétrico, DR Tipo A/B, DPS e normas ABNT NBR 17019 e NBR 5410.",
    "targetQuestion": "Qual potência de carregador residencial (wallbox) escolher e o que o quadro elétrico precisa ter conforme a ABNT NBR 17019?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "ABNT NBR 17019: Instalações Elétricas para Alimentação de Veículos Elétricos",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 353,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "energia-em-casa",
    "slug": "bateria-para-casa-quantas-horas-de-autonomia-voce-precisa-de-verdade",
    "file": "docs/artigos/353-bateria-para-casa-quantas-horas-autonomia.md",
    "publishedAt": "2026-07-14T12:00:00.000Z",
    "metaTitle": "Bateria para casa: quantos kWh você precisa | PratiGuide",
    "metaDescription": "Calcule quantos kWh de bateria LiFePO4 sua casa realmente precisa para atravessar apagões (cargas essenciais vs. ar-condicionado) e preços no Brasil 2026.",
    "targetQuestion": "Como calcular quantos kWh de bateria residencial (LiFePO4) uma casa precisa para manter cargas essenciais durante apagões?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "ANEEL: Resolução Normativa nº 1.000/2021 e Microgeração Distribuída",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Gov.br"
      },
      {
        "title": "ABNT NBR 5410: Segurança em Instalações Elétricas de Baixa Tensão",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 354,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "ia-pratica",
    "slug": "ia-local-no-seu-computador-o-que-roda-o-que-nao-roda-e-quanto-custa",
    "file": "docs/artigos/354-ia-local-no-seu-computador-o-que-roda-quanto-custa.md",
    "publishedAt": "2026-07-21T12:00:00.000Z",
    "metaTitle": "IA local no PC: o que roda e quanto custa | PratiGuide",
    "metaDescription": "Descubra quais modelos de IA rodam offline no seu PC ou Mac conforme VRAM/RAM (8 GB, 16 GB, 24 GB+), como testar no Ollama/LM Studio e custo real em 2026.",
    "targetQuestion": "Qual computador ou placa de vídeo é preciso para rodar IA local (LLMs offline) com boa velocidade e quando vale a pena?",
    "terms": [
      "privacidade",
      "homelab"
    ],
    "sources": [
      {
        "title": "Ollama Documentation: Hardware Requirements & Local Model Library",
        "url": "https://ollama.com/",
        "publisher": "Ollama"
      },
      {
        "title": "LM Studio Documentation: Running GGUF Models Locally",
        "url": "https://lmstudio.ai/docs",
        "publisher": "LM Studio"
      }
    ]
  },
  {
    "num": 355,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "impressao-3d",
    "slug": "primeira-camada-perfeita-nivelamento-aderencia-e-os-erros-que-soltam-a-peca",
    "file": "docs/artigos/355-primeira-camada-perfeita-nivelamento-aderencia.md",
    "publishedAt": "2026-07-28T12:00:00.000Z",
    "metaTitle": "Primeira camada perfeita na impressão 3D | PratiGuide",
    "metaDescription": "Resolva peças que soltam da mesa na impressão 3D: limpeza de placa PEI com detergente neutro, Z-offset, temperatura, velocidade e quando usar Brim.",
    "targetQuestion": "Como conseguir uma primeira camada perfeita na impressão 3D e evitar que a peça solte ou empene na mesa?",
    "terms": [
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Prusa Knowledge Base: First Layer Calibration & PEI Sheet Maintenance",
        "url": "https://help.prusa3d.com/",
        "publisher": "Prusa Research"
      },
      {
        "title": "OrcaSlicer Wiki: Calibration & First Layer Settings",
        "url": "https://github.com/SoftFever/OrcaSlicer",
        "publisher": "OrcaSlicer"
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
