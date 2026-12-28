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
    "num": 338,
    "originLocale": "es",
    "localOnly": true,
    "categorySlug": "energia-em-casa",
    "slug": "aerotermia-en-un-piso-comunidad-de-vecinos-ruido-y-coste-real",
    "file": "docs/artigos/338-aerotermia-en-un-piso-comunidad-ruido-coste.md",
    "publishedAt": "2026-03-31T12:00:00.000Z",
    "metaTitle": "Aerotermia en un piso: comunidad, ruido y coste | PratiGuide",
    "metaDescription": "Guía práctica para instalar aerotermia en un piso en España (2026): Ley de Propiedad Horizontal, límites de ruido nocturno, RITE y coste real.",
    "targetQuestion": "¿Se puede instalar aerotermia en un piso en España, qué exige la comunidad de vecinos y cuál es su coste real?",
    "terms": [],
    "sources": [
      {
        "title": "IDAE: Guía técnica de bombas de calor y aerotermia en edificación",
        "url": "https://www.idae.es/",
        "publisher": "IDAE / Gobierno de España"
      },
      {
        "title": "BOE: Ley 49/1960, de 21 de julio, sobre Propiedad Horizontal (LPH)",
        "url": "https://www.boe.es/buscar/act.php?id=BOE-A-1960-10906",
        "publisher": "BOE España"
      },
      {
        "title": "BOE: Real Decreto 1027/2007 (RITE) - Reglamento de Instalaciones Térmicas en los Edificios",
        "url": "https://www.boe.es/buscar/act.php?id=BOE-A-2007-15820",
        "publisher": "BOE España"
      }
    ]
  },
  {
    "num": 339,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "mobilidade-eletrica",
    "slug": "custo-por-quilometro-eletrico-hibrido-gasolina-e-etanol-na-mesma-conta",
    "file": "docs/artigos/339-custo-por-quilometro-eletrico-hibrido-gasolina-etanol.md",
    "publishedAt": "2026-04-07T12:00:00.000Z",
    "metaTitle": "Custo por km: elétrico, híbrido, gasolina e etanol",
    "metaDescription": "Compare na mesma conta (Brasil 2026, ANP/ANEEL/Inmetro) quanto custa 1 km rodado em carro elétrico, híbrido, gasolina e etanol, com perda AC e IPVA.",
    "targetQuestion": "Quanto custa rodar 1 km no Brasil em 2026 comparando carro elétrico, híbrido, gasolina e etanol na mesma fórmula?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "ANP: Levantamento Semanal de Preços de Combustíveis no Brasil",
        "url": "https://www.gov.br/anp/pt-br",
        "publisher": "ANP / Gov.br"
      },
      {
        "title": "Inmetro: Programa Brasileiro de Etiquetagem Veicular (PBEV)",
        "url": "https://www.gov.br/inmetro/pt-br",
        "publisher": "Inmetro"
      },
      {
        "title": "ANEEL: Tarifas Residenciais de Energia Elétrica",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Gov.br"
      }
    ]
  },
  {
    "num": 340,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "energia-em-casa",
    "slug": "conta-de-luz-alta-diagnostico-por-aparelho-antes-de-pensar-em-painel-solar",
    "file": "docs/artigos/340-conta-de-luz-alta-diagnostico-por-aparelho.md",
    "publishedAt": "2026-04-14T12:00:00.000Z",
    "metaTitle": "Conta de luz alta: diagnóstico por aparelho | PratiGuide",
    "metaDescription": "Descubra os vilões da sua conta de luz (chuveiro, ar, geladeira e fuga de corrente) com teste no medidor e wattímetro antes de comprar painel solar.",
    "targetQuestion": "Como diagnosticar qual aparelho ou fuga de corrente está deixando a conta de luz alta antes de investir em energia solar?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Procel / Inmetro: Tabelas de Consumo e Eficiência Energética de Eletrodomésticos",
        "url": "https://www.gov.br/inmetro/pt-br",
        "publisher": "Procel / Inmetro"
      },
      {
        "title": "ANEEL: Resolução Normativa nº 1.000/2021 (Direitos e Deveres do Consumidor de Energia)",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Gov.br"
      }
    ]
  },
  {
    "num": 341,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "ia-pratica",
    "slug": "agente-de-ia-para-tarefa-repetitiva-onde-ajuda-e-onde-inventa",
    "file": "docs/artigos/341-agente-de-ia-tarefa-repetitiva-onde-ajuda-inventa.md",
    "publishedAt": "2026-04-21T12:00:00.000Z",
    "metaTitle": "Agente de IA para tarefa repetitiva: limites | PratiGuide",
    "metaDescription": "Saiba onde agentes de IA economizam tempo em tarefas repetitivas (triagem, extração, rascunhos) e onde alucinam ou exigem aprovação humana.",
    "targetQuestion": "Em quais tarefas repetitivas um agente de IA realmente funciona e quais travas de segurança evitam erros graves?",
    "terms": [
      "privacidade",
      "homelab"
    ],
    "sources": [
      {
        "title": "OWASP Top 10 for Large Language Model Applications",
        "url": "https://genai.owasp.org/",
        "publisher": "OWASP"
      },
      {
        "title": "Lei 13.709/2018 (LGPD): Proteção de Dados Pessoais no Brasil",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 342,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "impressao-3d",
    "slug": "filamento-pla-petg-e-abs-qual-usar-para-cada-peca-sem-errar-a-compra",
    "file": "docs/artigos/342-filamento-pla-petg-abs-qual-usar-sem-errar.md",
    "publishedAt": "2026-04-28T12:00:00.000Z",
    "metaTitle": "PLA, PETG ou ABS: qual filamento escolher | PratiGuide",
    "metaDescription": "Compare PLA, PETG e ABS/ASA em temperatura, resistência, umidade e ventilação para escolher o filamento certo para cada peça 3D em casa.",
    "targetQuestion": "Qual é a diferença prática entre filamento PLA, PETG e ABS e qual usar para cada tipo de peça na impressão 3D?",
    "terms": [
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Prusa Knowledge Base: Material Table (PLA, PETG, ABS, ASA)",
        "url": "https://help.prusa3d.com/materials",
        "publisher": "Prusa Research"
      },
      {
        "title": "UL Chemical Insights: 3D Printing Indoor Air Quality & VOC Emissions",
        "url": "https://chemicalinsights.org/",
        "publisher": "UL Research Institutes"
      }
    ]
  },
  {
    "num": 343,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "marcenaria",
    "slug": "cortar-madeira-reta-sem-bancada-profissional-guia-esquadro-e-paciencia",
    "file": "docs/artigos/343-cortar-madeira-reta-sem-bancada-profissional.md",
    "publishedAt": "2026-05-05T12:00:00.000Z",
    "metaTitle": "Cortar madeira reta sem bancada profissional | PratiGuide",
    "metaDescription": "Faça cortes retos e no esquadro em MDF e pinus em casa usando régua guia com grampos, desconto de kerf e base de sacrifício, com segurança.",
    "targetQuestion": "Como cortar madeira e MDF perfeitamente retos e no esquadro em casa sem ter serra de bancada profissional?",
    "terms": [
      "ferramentas básicas",
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Fundacentro / Ministério do Trabalho: Segurança em Máquinas e Poeiras de Madeira",
        "url": "https://www.gov.br/fundacentro/pt-br",
        "publisher": "Fundacentro / Gov.br"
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
