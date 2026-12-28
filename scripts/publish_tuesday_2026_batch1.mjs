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

  const directMatch = raw.match(/\*\*Resposta direta:\*\*\s*(.+)$/m)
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
    sections.get('Pontos-chave') || sections.get('O essencial em quatro pontos') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw =
    sections.get('Perguntas frequentes (FAQ)') || sections.get('Perguntas frequentes') || ''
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
    "num": 326,
    "categorySlug": "mobilidade-eletrica",
    "slug": "carro-eletrico-em-casa-quanto-custa-carregar-por-mes-conta-completa",
    "file": "docs/artigos/326-carro-eletrico-em-casa-custo-carregar-por-mes.md",
    "publishedAt": "2026-01-06T12:00:00.000Z",
    "metaTitle": "Carro elétrico em casa: custo mensal real | PratiGuide",
    "metaDescription": "Calcule quanto custa carregar um carro elétrico em casa no Brasil (ANEEL 2026), perda AC, comparação com gasolina e exigências elétricas NBR 5410.",
    "targetQuestion": "Quanto custa por mês carregar um carro elétrico em casa no Brasil e o que a instalação elétrica da garagem precisa ter?",
    "terms": [
      "homelab",
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "ANEEL: Tarifas Residenciais de Energia Elétrica no Brasil",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Gov.br"
      },
      {
        "title": "Inmetro: Programa Brasileiro de Etiquetagem Veicular (PBEV)",
        "url": "https://www.gov.br/inmetro/pt-br",
        "publisher": "Inmetro"
      },
      {
        "title": "ABNT NBR 17019: Instalações Elétricas para Alimentação de Veículos Elétricos",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 327,
    "categorySlug": "energia-em-casa",
    "slug": "energia-solar-residencial-quantos-paineis-sua-conta-de-luz-realmente-pede",
    "file": "docs/artigos/327-energia-solar-residencial-quantos-paineis-conta-de-luz.md",
    "publishedAt": "2026-01-13T12:00:00.000Z",
    "metaTitle": "Energia solar residencial: quantos painéis? | PratiGuide",
    "metaDescription": "Calcule quantos painéis solares sua conta de luz pede usando média de 12 meses, HSP regional (CRESESB), taxa mínima e regras da Lei 14.300/2022.",
    "targetQuestion": "Quantos painéis solares uma casa precisa conforme o consumo mensal em kWh e como a Lei 14.300 afeta a conta de luz?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "CRESESB / CEPEL: Potencial Solar e Horas de Sol Pleno (SunData)",
        "url": "https://cresesb.cepel.br/",
        "publisher": "CEPEL / Eletrobras"
      },
      {
        "title": "Lei 14.300/2022: Marco Legal da Microgeração e Minigeração Distribuída",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 328,
    "categorySlug": "ia-pratica",
    "slug": "ia-para-resumir-documento-longo-sem-colar-dado-sensivel-na-nuvem",
    "file": "docs/artigos/328-ia-para-resumir-documento-longo-sem-colar-dado-sensivel.md",
    "publishedAt": "2026-01-20T12:00:00.000Z",
    "metaTitle": "IA para resumir documento longo com privacidade",
    "metaDescription": "Resuma PDFs e contratos longos sem expor dados sensíveis na nuvem usando IA 100% local (Ollama/LM Studio) ou anonimização segura conforme a LGPD.",
    "targetQuestion": "Como usar IA para resumir documentos longos e contratos sem expor dados pessoais sensíveis na nuvem?",
    "terms": [
      "privacidade",
      "homelab"
    ],
    "sources": [
      {
        "title": "Lei 13.709/2018 (LGPD): Proteção de Dados Pessoais no Brasil",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "Ollama Documentation: Running Open LLMs Locally",
        "url": "https://ollama.com/",
        "publisher": "Ollama"
      }
    ]
  },
  {
    "num": 329,
    "categorySlug": "impressao-3d",
    "slug": "primeira-impressora-3d-o-que-comprar-para-imprimir-peca-util-em-casa",
    "file": "docs/artigos/329-primeira-impressora-3d-o-que-comprar-peca-util.md",
    "publishedAt": "2026-01-27T12:00:00.000Z",
    "metaTitle": "Primeira impressora 3D para peças úteis | PratiGuide",
    "metaDescription": "Escolha sua primeira impressora 3D FDM com nivelamento automático, mesa PEI e filamento PLA/PETG para imprimir peças úteis em casa sem frustração.",
    "targetQuestion": "Qual tipo de impressora 3D e acessórios essenciais comprar para imprimir peças úteis em casa sem dor de cabeça?",
    "terms": [
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Prusa Knowledge Base: PLA vs PETG Filament Guide",
        "url": "https://help.prusa3d.com/materials",
        "publisher": "Prusa Research"
      },
      {
        "title": "OrcaSlicer Documentation: First Layer & Calibration Guide",
        "url": "https://github.com/SoftFever/OrcaSlicer",
        "publisher": "OrcaSlicer"
      }
    ]
  },
  {
    "num": 330,
    "categorySlug": "marcenaria",
    "slug": "primeira-caixa-de-ferramentas-de-marcenaria-o-essencial-sem-comprar-a-loja",
    "file": "docs/artigos/330-primeira-caixa-ferramentas-marcenaria-essencial.md",
    "publishedAt": "2026-02-03T12:00:00.000Z",
    "metaTitle": "Primeira caixa de ferramentas de marcenaria | PratiGuide",
    "metaDescription": "Monte um kit enxuto com 8 ferramentas essenciais de marcenaria hobby (esquadro, parafusadeira, serrote, grampos, EPIs) sem gastar em máquinas paradas.",
    "targetQuestion": "Quais são as ferramentas essenciais para começar na marcenaria em casa sem comprar equipamentos desnecessários?",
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
  },
  {
    "num": 331,
    "categorySlug": "horta-produtiva",
    "slug": "borra-de-cafe-na-horta-o-que-faz-o-que-nao-faz-e-onde-ela-vai",
    "file": "docs/artigos/331-borra-de-cafe-na-horta-o-que-faz-onde-vai.md",
    "publishedAt": "2026-02-10T12:00:00.000Z",
    "metaTitle": "Borra de café na horta: o que funciona | PratiGuide",
    "metaDescription": "Veja com evidência agronômica por que a borra de café usada não acidifica o solo, onde ela funciona (composteira e minhocário) e onde evitar.",
    "targetQuestion": "Borra de café realmente acidifica o solo da horta ou aduba as plantas, e qual é a forma comprovada de usar esse resíduo?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Oregon State University Extension: Used Coffee Grounds in Gardens and Compost",
        "url": "https://extension.oregonstate.edu/",
        "publisher": "OSU Extension"
      },
      {
        "title": "Embrapa: Compostagem Doméstica e Aproveitamento de Resíduos Orgânicos",
        "url": "https://www.embrapa.br/",
        "publisher": "Embrapa"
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
  const data = parseMarkdownArticle(item.file, item)
  const categoryId = categoryIdBySlug.get(item.categorySlug)
  if (!categoryId) throw new Error(`Categoria não encontrada: ${item.categorySlug}`)

  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    draft: true,
    where: { slug: { equals: item.slug } },
    limit: 1,
    depth: 0,
    select: { id: true },
    overrideAccess: true,
  })

  let result
  if (found.docs[0]) {
    result = await payload.update({
      collection: 'articles',
      id: found.docs[0].id,
      locale: 'pt',
      data: {
        _status: 'published', manualPublishOnly: false, originLocale: 'pt', localOnly: false,
        ...data,
        category: categoryId,
        author: authorId,
      },
      draft: true,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  } else {
    result = await payload.create({
      collection: 'articles',
      locale: 'pt',
      data: {
        _status: 'published', manualPublishOnly: false, originLocale: 'pt', localOnly: false,
        ...data,
        slug: item.slug,
        category: categoryId,
        author: authorId,
      },
      draft: true,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  }

  console.log('ARTICLE_PUBLISHED_RETRO:', {
    num: item.num,
    id: result.id,
    slug: result.slug,
    publishedAt: result.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
    action: found.docs[0] ? 'updated' : 'created',
  })
}

process.exit(0)
