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

  const directMatch = raw.match(/\*\*(?:Resposta direta|Direct answer):\*\*\s*(.+)$/m)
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
    sections.get('Pontos-chave') || sections.get('O essencial em quatro pontos') || sections.get('Key takeaways') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw =
    sections.get('Perguntas frequentes (FAQ)') || sections.get('Perguntas frequentes') || sections.get('Frequently asked questions (FAQ)') || ''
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
    "num": 332,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "pets-pratico",
    "slug": "custo-mensal-de-cachorro-e-gato-racao-vacina-banho-e-imprevisto",
    "file": "docs/artigos/332-custo-mensal-cachorro-gato-racao-vacina-banho.md",
    "publishedAt": "2026-02-17T12:00:00.000Z",
    "metaTitle": "Custo mensal de cachorro e gato (2026) | PratiGuide",
    "metaDescription": "Veja quanto custa manter cachorro e gato por mês no Brasil em 2026: ração, higiene, vacinas rateadas, banho e reserva obrigatória de emergência.",
    "targetQuestion": "Quanto custa manter um cachorro ou gato por mês no Brasil em 2026 somando ração, prevenção, banho e imprevistos?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Instituto Pet Brasil: Censo Pet e Panorama do Mercado Brasileiro",
        "url": "https://institutopetbrasil.com/",
        "publisher": "Instituto Pet Brasil"
      },
      {
        "title": "CFMV: Orientações sobre Guarda Responsável e Saúde Animal",
        "url": "https://www.cfmv.gov.br/",
        "publisher": "Conselho Federal de Medicina Veterinária"
      }
    ]
  },
  {
    "num": 333,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "bicicleta-e-ar-livre",
    "slug": "manutencao-basica-da-bicicleta-corrente-freio-pneu-e-cambio-sem-oficina",
    "file": "docs/artigos/333-manutencao-basica-bicicleta-corrente-freio-pneu.md",
    "publishedAt": "2026-02-24T12:00:00.000Z",
    "metaTitle": "Manutenção básica da bicicleta em casa | PratiGuide",
    "metaDescription": "Aprenda a calibrar pneus, limpar e lubrificar a corrente, alinhar freios e fazer ajuste fino de câmbio da bicicleta em casa com 5 ferramentas.",
    "targetQuestion": "Como fazer a manutenção básica de pneus, corrente, freio e câmbio da bicicleta em casa sem oficina?",
    "terms": [
      "ferramentas básicas",
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Park Tool Repair Help: Chain Cleaning, Brakes & Derailleur Adjustment",
        "url": "https://www.parktool.com/en-us/blog/repair-help",
        "publisher": "Park Tool"
      },
      {
        "title": "Shimano Technical Documents: Drivetrain & Brake Maintenance",
        "url": "https://si.shimano.com/",
        "publisher": "Shimano"
      }
    ]
  },
  {
    "num": 334,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "foto-e-video-com-celular",
    "slug": "foto-boa-com-celular-luz-fundo-e-distancia-antes-de-qualquer-filtro",
    "file": "docs/artigos/334-foto-boa-com-celular-luz-fundo-distancia.md",
    "publishedAt": "2026-03-03T12:00:00.000Z",
    "metaTitle": "Foto boa com celular: luz, fundo e lente | PratiGuide",
    "metaDescription": "Melhore suas fotos com celular antes de usar filtros: limpeza de lente, luz lateral de janela, controle de fundo, escolha entre 1x/2x e exposição.",
    "targetQuestion": "Como tirar fotos muito melhores com celular controlando luz, fundo e distância sem depender de filtros?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Cambridge in Colour: Photography Tutorials on Lighting & Composition",
        "url": "https://www.cambridgeincolour.com/tutorials.htm",
        "publisher": "Cambridge in Colour"
      }
    ]
  },
  {
    "num": 335,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "audio-em-casa-e-vinil",
    "slug": "toca-discos-para-comecar-agulha-correia-caixa-e-o-que-nao-comprar",
    "file": "docs/artigos/335-toca-discos-para-comecar-agulha-correia-caixa.md",
    "publishedAt": "2026-03-10T12:00:00.000Z",
    "metaTitle": "Toca-discos para começar sem errar | PratiGuide",
    "metaDescription": "Escolha seu primeiro toca-discos com cápsula magnética, pré-phono e caixas ativas sem cair na armadilha das maletas que desgastam seus discos.",
    "targetQuestion": "Qual toca-discos e caixas acústicas comprar para começar no vinil sem estragar os discos?",
    "terms": [
      "manutenção preventiva"
    ],
    "sources": [
      {
        "title": "Audio-Technica Support: Turntable Setup, Phono/Line & Stylus Lifespan",
        "url": "https://www.audio-technica.com/en-us/support",
        "publisher": "Audio-Technica"
      }
    ]
  },
  {
    "num": 336,
    "originLocale": "pt",
    "localOnly": false,
    "categorySlug": "organizacao-da-vida-adulta",
    "slug": "documentos-da-familia-num-lugar-so-o-que-guardar-onde-e-por-quanto-tempo",
    "file": "docs/artigos/336-documentos-da-familia-num-lugar-so-o-que-guardar.md",
    "publishedAt": "2026-03-17T12:00:00.000Z",
    "metaTitle": "Documentos da família: o que guardar e prazo | PratiGuide",
    "metaDescription": "Organize os documentos da família em 5 pastas físicas + PDFs padronizados com prazos legais de guarda no Brasil (IRPF, contas, imóveis e INSS).",
    "targetQuestion": "Como organizar os documentos da família em pasta física e digital e por quanto tempo guardar cada um no Brasil?",
    "terms": [
      "privacidade",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "Lei 12.007/2009: Declaração Anual de Quitação de Débitos",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/lei/l12007.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "Decreto 10.278/2020: Digitalização de Documentos Públicos e Privados",
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/decreto/d10278.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "Código Tributário Nacional (Lei 5.172/1966): Prazos de Decadência e Prescrição",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 337,
    "originLocale": "en",
    "localOnly": true,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "winterizing-your-home-before-the-first-hard-freeze-pipes-gutters-and-heat",
    "file": "docs/artigos/337-winterizing-your-home-before-the-first-hard-freeze.md",
    "publishedAt": "2026-03-24T12:00:00.000Z",
    "metaTitle": "Winterizing Your Home Before a Hard Freeze | PratiGuide",
    "metaDescription": "Prevent burst pipes, ice dams, and heating failures before the first hard freeze with this practical checklist for faucets, gutters, furnace, and drafts.",
    "targetQuestion": "How do you winterize your home before the first hard freeze to prevent burst pipes, ice dams, and heating failures?",
    "terms": [],
    "sources": [
      {
        "title": "IBHS: Freezing Pipes Prevention and Cold Weather Guidance",
        "url": "https://ibhs.org/winter-weather/",
        "publisher": "Insurance Institute for Business & Home Safety"
      },
      {
        "title": "American Red Cross: Preventing and Thawing Frozen Pipes",
        "url": "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/winter-storm/frozen-pipes.html",
        "publisher": "American Red Cross"
      },
      {
        "title": "US Department of Energy / ENERGY STAR: Fall and Winter Energy-Saving Tips",
        "url": "https://www.energy.gov/energysaver/fall-and-winter-energy-saving-tips",
        "publisher": "US Department of Energy"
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
