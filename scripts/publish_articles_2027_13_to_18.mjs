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
  if (raw.includes('—')) {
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
    "num": 314,
    "categorySlug": "homelab-self-hosting-nas",
    "slug": "logs-do-homelab-onde-guardar-quanto-tempo-manter-e-como-ler-um-alerta",
    "file": "docs/artigos/314-logs-homelab-onde-guardar-quanto-tempo-ler-alerta.md",
    "publishedAt": "2027-01-06T12:00:00.000Z",
    "metaTitle": "Logs do homelab: rotação, retenção e alertas | PratiGuide",
    "metaDescription": "Configure rotação de logs no Docker e journald para não encher o SSD, defina retenção certa e aprenda os 5 comandos para ler alertas no homelab.",
    "targetQuestion": "Onde guardar os logs do homelab, por quanto tempo manter sem encher o disco e como ler alertas críticos rapidamente?",
    "terms": [
      "homelab",
      "Docker",
      "SMART",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "Docker Documentation: Configure Logging Drivers and Log Rotation (json-file)",
        "url": "https://docs.docker.com/engine/logging/drivers/json-file/",
        "publisher": "Docker Inc."
      },
      {
        "title": "systemd-journald.service and journald.conf Manual",
        "url": "https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html",
        "publisher": "freedesktop.org / systemd"
      }
    ]
  },
  {
    "num": 315,
    "categorySlug": "automacao-residencial-local-sem-nuvem",
    "slug": "sensor-de-fumaca-e-de-gas-com-alerta-local-sirene-luz-e-notificacao",
    "file": "docs/artigos/315-sensor-fumaca-gas-alerta-local-sirene-luz.md",
    "publishedAt": "2027-01-08T12:00:00.000Z",
    "metaTitle": "Sensor de fumaça e gás com alerta local | PratiGuide",
    "metaDescription": "Escolha e instale detectores de fumaça e gás (GLP e GN) na altura certa com sirene própria e alerta local no Home Assistant sem depender da nuvem.",
    "targetQuestion": "Como montar alertas locais de fumaça e vazamento de gás no Home Assistant com sirene independente, luzes de evacuação e notificação crítica?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Corpo de Bombeiros / NFPA: Smoke and Combustible Gas Detector Placement Guide",
        "url": "https://www.nfpa.org/education-and-research/home-fire-safety/smoke-alarms",
        "publisher": "NFPA"
      },
      {
        "title": "Home Assistant Companion Docs: Critical Notifications for Safety Alerts",
        "url": "https://companion.home-assistant.io/docs/notifications/critical-notifications/",
        "publisher": "Home Assistant / Open Home Foundation"
      }
    ]
  },
  {
    "num": 316,
    "categorySlug": "seguranca-digital-pratica",
    "slug": "troca-de-chip-sim-swap-proteja-o-numero-que-recebe-os-seus-codigos",
    "file": "docs/artigos/316-troca-chip-sim-swap-proteja-numero-codigos.md",
    "publishedAt": "2027-01-10T12:00:00.000Z",
    "metaTitle": "SIM swap (troca de chip): proteja seus códigos | PratiGuide",
    "metaDescription": "Saiba como funciona o golpe de SIM swap, elimine o SMS das contas críticas (2FA por app e passkeys), proteja sua linha na operadora e aja rápido.",
    "targetQuestion": "Como funciona o golpe da troca de chip (SIM swap), como proteger seu número e contas críticas e o que fazer se o sinal cair de repente?",
    "terms": [
      "privacidade",
      "2FA"
    ],
    "sources": [
      {
        "title": "Anatel: Direitos do Consumidor e Segurança na Troca de Chip e Portabilidade",
        "url": "https://www.gov.br/anatel/pt-br/consumidor",
        "publisher": "Anatel / Gov.br"
      },
      {
        "title": "CERT.br / NIC.br: Autenticação em Duas Etapas e Prevenção a SIM Swap",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 317,
    "categorySlug": "genealogia-historia-da-familia",
    "slug": "listas-de-passageiros-de-navios-portos-datas-e-as-grafias-do-sobrenome",
    "file": "docs/artigos/317-listas-passageiros-navios-portos-datas-sobrenome.md",
    "publishedAt": "2027-01-13T12:00:00.000Z",
    "metaTitle": "Listas de passageiros de navios: onde buscar | PratiGuide",
    "metaDescription": "Encontre listas de bordo e livros da Hospedaria de Imigrantes grátis (Museu da Imigração, SIAN e FamilySearch) vencendo variações de sobrenomes.",
    "targetQuestion": "Onde pesquisar gratuitamente listas de passageiros de navios que chegaram ao Brasil e como lidar com as variações de grafia dos sobrenomes?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "Museu da Imigração do Estado de São Paulo: Acervo Digital da Hospedaria",
        "url": "https://acervodigital.museudaimigracao.org.br/",
        "publisher": "Museu da Imigração SP"
      },
      {
        "title": "Arquivo Nacional (Brasil): SIAN e Listas de Passageiros do Porto do Rio",
        "url": "https://sian.an.gov.br/",
        "publisher": "Arquivo Nacional"
      }
    ]
  },
  {
    "num": 318,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "misturador-monocomando-pingando-troca-do-cartucho-ceramico-em-30",
    "file": "docs/artigos/318-misturador-monocomando-pingando-troca-cartucho-ceramico.md",
    "publishedAt": "2027-01-15T12:00:00.000Z",
    "metaTitle": "Misturador monocomando pingando: troque o cartucho",
    "metaDescription": "Troque o cartucho cerâmico (35 mm ou 40 mm) do misturador monocomando pingando em 30 minutos fechando fria e quente, sem trocar a torneira inteira.",
    "targetQuestion": "Como trocar o cartucho cerâmico de um misturador monocomando pingando em 30 minutos e escolher a peça de reposição exata?",
    "terms": [
      "manutenção preventiva",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 10281: Torneiras e Misturadores (Requisitos e Manutenção)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Manuais Técnicos de Troca de Cartucho Monocomando (Deca / Docol)",
        "url": "https://www.deca.com.br/",
        "publisher": "Deca / Docol"
      }
    ]
  },
  {
    "num": 319,
    "categorySlug": "meliponicultura-abelhas-sem-ferrao",
    "slug": "alimentacao-proteica-com-polen-quando-oferecer-e-como-preparar-com",
    "file": "docs/artigos/319-alimentacao-proteica-polen-quando-oferecer-preparar.md",
    "publishedAt": "2027-01-17T12:00:00.000Z",
    "metaTitle": "Bombom de pólen para abelhas sem ferrão | PratiGuide",
    "metaDescription": "Saiba quando oferecer alimentação proteica com pólen, como fazer o bombom envolto em cera mista no ponto firme e evitar ataques de forídeos.",
    "targetQuestion": "Quando oferecer alimentação proteica com pólen para abelhas sem ferrão e como preparar bombom de pólen com segurança sem atrair forídeos?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Alimentação Artificial Energética e Proteica para Abelhas sem Ferrão",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Boas Práticas Nutricionais na Meliponicultura",
        "url": "https://abelha.org.br/",
        "publisher": "A.B.E.L.H.A."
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
        _status: 'draft',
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
        _status: 'draft',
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

  console.log('ARTICLE_SCHEDULED_DRAFT:', {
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
