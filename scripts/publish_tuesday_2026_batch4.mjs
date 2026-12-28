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
    "num": 344,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "horta-produtiva",
    "slug": "casca-de-ovo-na-horta-calcio-lento-demais-para-salvar-o-tomate",
    "file": "docs/artigos/344-casca-de-ovo-na-horta-calcio-lento-tomate.md",
    "publishedAt": "2026-05-12T12:00:00.000Z",
    "metaTitle": "Casca de ovo na horta: por que não salva o tomate",
    "metaDescription": "Entenda por que a casca de ovo libera cálcio lento demais para evitar fundo preto no tomate, onde ela funciona (composteira) e o que resolve na safra.",
    "targetQuestion": "Casca de ovo na horta evita fundo preto no tomate e qual é a forma certa de prevenir a podridão apical?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Embrapa Hortaliças: Cultivo de Tomate e Manejo de Podridão Apical",
        "url": "https://www.embrapa.br/hortalicas",
        "publisher": "Embrapa"
      },
      {
        "title": "Oregon State University Extension: Eggshells in the Garden & Blossom End Rot",
        "url": "https://extension.oregonstate.edu/",
        "publisher": "OSU Extension"
      }
    ]
  },
  {
    "num": 345,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "pets-pratico",
    "slug": "casa-segura-para-pet-fio-produto-de-limpeza-janela-e-porta",
    "file": "docs/artigos/345-casa-segura-para-pet-fio-produto-janela-porta.md",
    "publishedAt": "2026-05-19T12:00:00.000Z",
    "metaTitle": "Casa segura para pet: fios, janelas e limpeza | PratiGuide",
    "metaDescription": "Adapte sua casa para cachorro e gato sem acidentes: telas ABNT NBR 16046, proteção de fios elétricos, produtos seguros, plantas tóxicas e barreira de porta.",
    "targetQuestion": "Como adaptar janelas, fios elétricos, produtos de limpeza e portas para deixar a casa segura para cachorro e gato?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "ASPCA Animal Poison Control: Toxic and Non-Toxic Plants & Household Hazards",
        "url": "https://www.aspca.org/pet-care/animal-poison-control",
        "publisher": "ASPCA"
      },
      {
        "title": "ABNT NBR 16046: Redes de Proteção para Edificações",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "CFMV: Orientações de Guarda Responsável e Bem-Estar Animal",
        "url": "https://www.cfmv.gov.br/",
        "publisher": "CFMV"
      }
    ]
  },
  {
    "num": 346,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "bicicleta-e-ar-livre",
    "slug": "pneu-de-bicicleta-furado-na-rua-trocar-camara-e-voltar-pedalando",
    "file": "docs/artigos/346-pneu-bicicleta-furado-na-rua-trocar-camara.md",
    "publishedAt": "2026-05-26T12:00:00.000Z",
    "metaTitle": "Pneu de bicicleta furado na rua: como trocar | PratiGuide",
    "metaDescription": "Troque a câmara de ar furada da bicicleta na rua em 10 minutos: kit mínimo, como soltar só um lado do pneu, achar o objeto e montar sem beliscar.",
    "targetQuestion": "Como trocar a câmara de ar de um pneu de bicicleta furado na rua sem beliscar a câmara nova?",
    "terms": [
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Park Tool Repair Help: Tire and Tube Removal & Installation",
        "url": "https://www.parktool.com/en-us/blog/repair-help",
        "publisher": "Park Tool"
      }
    ]
  },
  {
    "num": 347,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "foto-e-video-com-celular",
    "slug": "backup-das-fotos-da-familia-celular-computador-e-copia-fora-de-casa",
    "file": "docs/artigos/347-backup-das-fotos-da-familia-celular-computador-fora.md",
    "publishedAt": "2026-06-02T12:00:00.000Z",
    "metaTitle": "Backup das fotos da família: regra 3-2-1 | PratiGuide",
    "metaDescription": "Proteja as fotos da família contra roubo de celular, HD queimado e bloqueio de conta na nuvem com a regra 3-2-1, pastas por ano e teste de restauração.",
    "targetQuestion": "Como fazer backup seguro das fotos da família entre celular, computador, HD externo e nuvem sem depender de sincronização?",
    "terms": [
      "backup 3-2-1",
      "privacidade",
      "homelab"
    ],
    "sources": [
      {
        "title": "CISA: Data Backup Options and the 3-2-1 Backup Strategy",
        "url": "https://www.cisa.gov/",
        "publisher": "CISA"
      },
      {
        "title": "Immich Documentation: Self-Hosted Photo and Video Management",
        "url": "https://immich.app/docs",
        "publisher": "Immich"
      }
    ]
  },
  {
    "num": 348,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "audio-em-casa-e-vinil",
    "slug": "disco-de-vinil-usado-avaliar-risco-sujeira-e-prensagem-sem-pagar-caro",
    "file": "docs/artigos/348-disco-de-vinil-usado-avaliar-risco-sujeira-prensagem.md",
    "publishedAt": "2026-06-09T12:00:00.000Z",
    "metaTitle": "Disco de vinil usado: avaliar risco e preço | PratiGuide",
    "metaDescription": "Avalie discos de vinil usados em 60 segundos: riscos vs. sujeira, empenamento, código runout, escala Goldmine (VG+) e preço real no Discogs.",
    "targetQuestion": "Como avaliar risco, empenamento, prensagem e preço justo ao comprar discos de vinil usados?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Goldmine Magazine: Record Grading Guide (NM, VG+, VG, G+)",
        "url": "https://www.goldminemag.com/collector-resources/record-grading-101",
        "publisher": "Goldmine"
      },
      {
        "title": "Discogs Help: How to Grade Items & Identify Matrix/Runout",
        "url": "https://support.discogs.com/",
        "publisher": "Discogs"
      }
    ]
  },
  {
    "num": 349,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "organizacao-da-vida-adulta",
    "slug": "inventario-da-casa-para-seguro-e-mudanca-foto-nota-e-numero-de-serie",
    "file": "docs/artigos/349-inventario-da-casa-para-seguro-mudanca-foto-nota.md",
    "publishedAt": "2026-06-16T12:00:00.000Z",
    "metaTitle": "Inventário da casa para seguro e mudança | PratiGuide",
    "metaDescription": "Monte o inventário da casa em 90 minutos com vídeo por cômodo, fotos de número de série, planilha de 7 colunas e cópia fora de casa para seguro ou mudança.",
    "targetQuestion": "Como fazer o inventário dos bens da casa com fotos, notas fiscais e número de série para seguro residencial ou mudança?",
    "terms": [
      "backup 3-2-1",
      "privacidade"
    ],
    "sources": [
      {
        "title": "SUSEP: Orientações ao Consumidor sobre Seguro Residencial",
        "url": "https://www.gov.br/susep/pt-br",
        "publisher": "SUSEP / Gov.br"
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
