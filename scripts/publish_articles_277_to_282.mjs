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
    "num": 277,
    "slug": "homelab-usado-e-hardware-de-segunda-mao-o-que-testar-antes-de-comprar",
    "file": "docs/artigos/277-homelab-usado-hardware-segunda-mao-o-que-testar.md",
    "publishedAt": "2026-10-07T12:00:00.000Z",
    "metaTitle": "Homelab usado: o que testar antes de comprar | PratiGuide",
    "metaDescription": "Economize comprando mini PC corporativo usado para homelab: teste BIOS/Computrace, MemTest86+, SMART dos discos, temperatura e rede Gigabit.",
    "targetQuestion": "O que testar antes de comprar um mini PC usado ou hardware de segunda mão para montar um homelab confiável e econômico?",
    "terms": [
      "homelab",
      "NAS",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "MemTest86+ Official Project: Open-Source Memory Testing Tool",
        "url": "https://www.memtest.org/",
        "publisher": "MemTest86+"
      },
      {
        "title": "smartmontools (smartctl): S.M.A.R.T. Health Diagnostics for HDDs and NVMe SSDs",
        "url": "https://www.smartmontools.org/",
        "publisher": "smartmontools"
      }
    ]
  },
  {
    "num": 278,
    "slug": "manutencao-anual-da-casa-inteligente-baterias-firmware-e-testes-de",
    "file": "docs/artigos/278-manutencao-anual-casa-inteligente-baterias-firmware-testes.md",
    "publishedAt": "2026-10-09T12:00:00.000Z",
    "metaTitle": "Manutenção anual da casa inteligente local | PratiGuide",
    "metaDescription": "Checklist anual de 2 horas para manter o Home Assistant estável: baterias críticas, firmwares, faxina do banco e teste do cabo desplugado.",
    "targetQuestion": "Como fazer a manutenção anual da casa inteligente (baterias, firmwares, limpeza de banco de dados e testes de falha sem internet) em 2 horas?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Recorder Database Maintenance and Backup",
        "url": "https://www.home-assistant.io/integrations/recorder/",
        "publisher": "Home Assistant"
      },
      {
        "title": "Zigbee2MQTT Documentation: Coordinator Backup and OTA Firmware Updates",
        "url": "https://www.zigbee2mqtt.io/guide/usage/ota_updates.html",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 279,
    "slug": "plano-de-emergencia-digital-da-familia-em-uma-pagina-contatos-e",
    "file": "docs/artigos/279-plano-emergencia-digital-familia-uma-pagina.md",
    "publishedAt": "2026-10-11T12:00:00.000Z",
    "metaTitle": "Plano de emergência digital em 1 página | PratiGuide",
    "metaDescription": "Monte o plano de emergência digital da família em 1 página sem expor senhas: telefones oficiais, celular roubado, Pix/MED e conta invadida.",
    "targetQuestion": "Como montar um plano de emergência digital da família em uma única página com contatos oficiais e ações imediatas sem expor senhas?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Ministério da Justiça (Brasil): Programa Celular Seguro Gov.br",
        "url": "https://celularseguro.mj.gov.br/",
        "publisher": "MJSP / Gov.br"
      },
      {
        "title": "CERT.br / NIC.br: Guia de Resposta Rápida a Incidentes Pessoais",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 280,
    "slug": "preservacao-de-longo-prazo-formatos-copias-e-quem-fica-com-o-acervo",
    "file": "docs/artigos/280-preservacao-longo-prazo-formatos-copias-acervo.md",
    "publishedAt": "2026-10-14T12:00:00.000Z",
    "metaTitle": "Preservação do acervo genealógico por 50 anos | PratiGuide",
    "metaDescription": "Proteja sua árvore e fotos da família por décadas usando formatos abertos (GEDCOM, PDF/A, TIFF), regra 3-2-1, papel e guardião do acervo.",
    "targetQuestion": "Como preservar um acervo genealógico e de fotos da família por décadas escolhendo formatos abertos, cópias 3-2-1 e um guardião?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "Library of Congress: Sustainability of Digital Formats (TIFF, PDF/A, UTF-8)",
        "url": "https://www.loc.gov/preservation/digital/formats/",
        "publisher": "Library of Congress"
      },
      {
        "title": "FamilySearch GEDCOM Specification: Open Standard for Genealogical Data",
        "url": "https://gedcom.io/",
        "publisher": "FamilySearch / GEDCOM"
      }
    ]
  },
  {
    "num": 281,
    "slug": "kit-de-emergencia-domestica-vazamento-falta-de-luz-e-chave-reserva",
    "file": "docs/artigos/281-kit-emergencia-domestica-vazamento-falta-luz-chave-reserva.md",
    "publishedAt": "2026-10-16T12:00:00.000Z",
    "metaTitle": "Kit de emergência doméstica essencial | PratiGuide",
    "metaDescription": "Monte o kit de emergência da casa para vazamento (fita autofusão, tampão 1/2\"), falta de luz sem velas e chave reserva segura sem improviso.",
    "targetQuestion": "O que colocar em um kit enxuto de emergência doméstica para vazamento de água, falta de luz e onde guardar a chave reserva com segurança?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Corpo de Bombeiros / Defesa Civil: Prevenção de Incêndios Domésticos e Vazamento de Gás",
        "url": "https://www.gov.br/mdr/pt-br/assuntos/protecao-e-defesa-civil",
        "publisher": "Defesa Civil / Gov.br"
      },
      {
        "title": "ABNT NBR 12693: Sistemas de Proteção por Extintores de Incêndio (Classe ABC)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 282,
    "slug": "flores-de-quintal-horta-e-calcada-que-mais-atraem-abelhas-nativas",
    "file": "docs/artigos/282-flores-quintal-horta-calcada-atraem-abelhas-nativas.md",
    "publishedAt": "2026-10-18T12:00:00.000Z",
    "metaTitle": "Flores que mais atraem abelhas nativas | PratiGuide",
    "metaDescription": "Escolha flores de quintal, horta e calçada (manjericão, cosmos, amor-agarradinho, pitanga, aroeira) para alimentar abelhas sem ferrão o ano todo.",
    "targetQuestion": "Quais flores de quintal, ervas de horta e árvores de calçada mais atraem e alimentam abelhas nativas sem ferrão ao longo do ano?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Pasto Meliponícola e Plantas Atrativas para Abelhas Nativas sem Ferrão",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Guia de Plantas Amigas das Abelhas e Alerta sobre Espatódea",
        "url": "https://abelha.org.br/",
        "publisher": "A.B.E.L.H.A."
      }
    ]
  }
]

for (const item of batch) {
  const data = parseMarkdownArticle(item.file, item)
  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    where: { slug: { equals: item.slug } },
    limit: 1,
    depth: 0,
    select: { id: true },
    overrideAccess: true,
  })
  if (!found.docs[0]) {
    throw new Error(`Artigo #${item.num} não encontrado no Payload: ${item.slug}`)
  }
  const updated = await payload.update({
    collection: 'articles',
    id: found.docs[0].id,
    locale: 'pt',
    data,
    draft: false,
    depth: 0,
    select: { slug: true, publishedAt: true },
    overrideAccess: true,
    context: { skipTranslation: true },
  })
  console.log('ARTICLE_PUBLISHED:', {
    num: item.num,
    id: updated.id,
    slug: updated.slug,
    publishedAt: updated.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
  })
}

process.exit(0)
