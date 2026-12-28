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
    "num": 362,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "organizacao-da-vida-adulta",
    "slug": "mudanca-de-casa-sem-perder-nada-caixa-etiqueta-e-primeira-noite",
    "file": "docs/artigos/362-mudanca-de-casa-sem-perder-nada-caixa-etiqueta.md",
    "publishedAt": "2026-09-15T12:00:00.000Z",
    "metaTitle": "Mudança de casa sem perder nada: guia prático",
    "metaDescription": "Organize sua mudança em 3 semanas sem extravios: etiquetas em 2 lados, cores por cômodo, Caixa da Primeira Noite e cuidados com geladeira e documentos.",
    "targetQuestion": "Como organizar caixas, etiquetas e a Caixa da Primeira Noite para fazer mudança de casa sem perder nada?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Procon-SP / Senacon: Orientações ao Consumidor na Contratação de Transportadoras de Mudança",
        "url": "https://www.procon.sp.gov.br/",
        "publisher": "Procon-SP"
      }
    ]
  },
  {
    "num": 363,
    "originLocale": "en",
    "localOnly": true,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "ice-dams-on-the-roof-why-they-form-and-how-insulation-prevents-them",
    "file": "docs/artigos/363-ice-dams-on-roof-why-they-form-insulation.md",
    "publishedAt": "2026-09-22T12:00:00.000Z",
    "metaTitle": "Ice Dams on the Roof: Causes & Prevention | PratiGuide",
    "metaDescription": "Learn why roof ice dams form, how attic air sealing plus R-49/R-60 insulation permanently stop them, and safe snow-removal steps during winter storms.",
    "targetQuestion": "Why do ice dams form on roofs in winter and how do attic air sealing, insulation, and ventilation prevent them permanently?",
    "terms": [],
    "sources": [
      {
        "title": "University of Minnesota Extension: Dealing with and Preventing Ice Dams",
        "url": "https://extension.umn.edu/protecting-home-rain-and-ice/dealing-and-preventing-ice-dams",
        "publisher": "University of Minnesota Extension"
      },
      {
        "title": "ENERGY STAR / US DOE: Rule Your Attic (Air Sealing & Insulation Guide)",
        "url": "https://www.energystar.gov/saveathome/seal_insulate",
        "publisher": "US EPA / ENERGY STAR"
      }
    ]
  },
  {
    "num": 364,
    "originLocale": "es",
    "localOnly": true,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "tinaco-y-cisterna-en-mexico-limpieza-cada-seis-meses-y-presion-de-agua",
    "file": "docs/artigos/364-tinaco-y-cisterna-en-mexico-limpieza-presion.md",
    "publishedAt": "2026-09-29T12:00:00.000Z",
    "metaTitle": "Tinaco y cisterna en México: limpieza y presión",
    "metaDescription": "Guía práctica en México (COFEPRIS / NOM-127): cómo lavar y desinfectar tinaco y cisterna cada 6 meses con cloro seguro y cómo mejorar la presión de agua.",
    "targetQuestion": "¿Cómo lavar y desinfectar el tinaco y la cisterna cada 6 meses en México y cómo mejorar la baja presión de agua en casa?",
    "terms": [],
    "sources": [
      {
        "title": "COFEPRIS / Secretaría de Salud de México: Saneamiento Básico y Desinfección de Tinacos y Cisternas",
        "url": "https://www.gob.mx/cofepris",
        "publisher": "COFEPRIS / Gobierno de México"
      },
      {
        "title": "DOF: Norma Oficial Mexicana NOM-127-SSA1-2021 (Agua para uso y consumo humano)",
        "url": "https://www.dof.gob.mx/",
        "publisher": "Diario Oficial de la Federación / México"
      }
    ]
  },
  {
    "num": 365,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "mobilidade-eletrica",
    "slug": "recarga-de-carro-eletrico-em-condominio-regra-medicao-e-rateio-sem-briga",
    "file": "docs/artigos/365-recarga-carro-eletrico-condominio-regra-rateio.md",
    "publishedAt": "2026-10-06T12:00:00.000Z",
    "metaTitle": "Recarga de carro elétrico em condomínio | PratiGuide",
    "metaDescription": "Aprove a recarga de carro elétrico no condomínio sem conflito: laudo com ART, ABNT NBR 17019, normas de Bombeiros, medição individual e rateio justo.",
    "targetQuestion": "Como aprovar e instalar ponto de recarga para carro elétrico em condomínio com medição individual e rateio justo sem conflito?",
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
        "title": "Código Civil Brasileiro (Lei 10.406/2002): Artigos 1.341 e 1.342 sobre Obras em Condomínios",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 366,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "energia-em-casa",
    "slug": "solar-em-condominio-telhado-comum-rateio-e-aprovacao-em-assembleia",
    "file": "docs/artigos/366-solar-em-condominio-telhado-comum-rateio-assembleia.md",
    "publishedAt": "2026-10-13T12:00:00.000Z",
    "metaTitle": "Energia solar em condomínio: regras e rateio | PratiGuide",
    "metaDescription": "Entenda energia solar em condomínios no Brasil (Lei 14.300/2022, EMUC vs. área comum): quórum de assembleia, laudo de telhado, SPDA e retorno real.",
    "targetQuestion": "Como funciona a instalação de energia solar em condomínio (área comum vs. EMUC), qual quórum é exigido e o que checar no telhado?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Lei 14.300/2022: Marco Legal da Microgeração e EMUC em Condomínios",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "ANEEL: Resolução Normativa nº 1.000/2021 (Geração Distribuída)",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Gov.br"
      }
    ]
  },
  {
    "num": 367,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "ia-pratica",
    "slug": "prompt-bom-para-tarefa-concreta-contexto-formato-e-criterio-de-aceite",
    "file": "docs/artigos/367-prompt-bom-para-tarefa-concreta-contexto-formato.md",
    "publishedAt": "2026-10-20T12:00:00.000Z",
    "metaTitle": "Prompt bom para tarefa concreta: 4 blocos | PratiGuide",
    "metaDescription": "Escreva prompts de IA que funcionam de primeira usando 4 blocos objetivos: objetivo, contexto real, formato fechado e critérios de aceite sem enrolação.",
    "targetQuestion": "Qual estrutura de prompt entrega resultados úteis em tarefas concretas com IA sem respostas genéricas ou inventadas?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Anthropic Prompt Engineering Guide: Be Clear, Direct & Use Examples",
        "url": "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview",
        "publisher": "Anthropic"
      },
      {
        "title": "Google AI for Developers: Prompt Design Strategies",
        "url": "https://ai.google.dev/gemini-api/docs/prompting-strategies",
        "publisher": "Google AI"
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
