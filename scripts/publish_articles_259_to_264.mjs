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
    "num": 259,
    "slug": "plano-de-expansao-do-homelab-storage-memoria-e-rede-na-ordem-certa",
    "file": "docs/artigos/259-plano-expansao-homelab-storage-memoria-rede.md",
    "publishedAt": "2026-08-26T12:00:00.000Z",
    "metaTitle": "Plano de expansão do homelab na ordem certa | PratiGuide",
    "metaDescription": "Expanda seu homelab sem gastar à toa: ordem certa entre UPS/backup, memória RAM, discos CMR maiores, rede 2.5 GbE e separação em dois nós.",
    "targetQuestion": "Qual é a ordem certa para expandir um homelab (storage, memória RAM, rede 2.5 GbE e novos nós) sem desperdiçar dinheiro em upgrades sem gargalo?",
    "terms": [
      "homelab",
      "NAS",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Proxmox VE Documentation: Monitoring CPU, Memory, I/O Delay and Storage",
        "url": "https://pve.proxmox.com/pve-docs/",
        "publisher": "Proxmox"
      },
      {
        "title": "OpenZFS Documentation: ARC Memory Sizing and Pool Capacity Best Practices",
        "url": "https://openzfs.github.io/openzfs-docs/",
        "publisher": "OpenZFS"
      }
    ]
  },
  {
    "num": 260,
    "slug": "automacao-de-natal-e-festas-luzes-e-tomadas-com-agenda-e-seguranca",
    "file": "docs/artigos/260-automacao-natal-festas-luzes-tomadas-seguranca.md",
    "publishedAt": "2026-08-28T12:00:00.000Z",
    "metaTitle": "Automação de Natal e festas com segurança | PratiGuide",
    "metaDescription": "Automatize pisca-piscas e árvore de Natal no Home Assistant pelo pôr do sol com tomadas seguras, proteção externa IP44/IP65 e Modo Férias.",
    "targetQuestion": "Como automatizar luzes de Natal, árvore e decoração externa com tomadas inteligentes no Home Assistant garantindo segurança elétrica e economia?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Sun Trigger and Light/Switch Groups",
        "url": "https://www.home-assistant.io/integrations/sun/",
        "publisher": "Home Assistant"
      },
      {
        "title": "INMETRO / ABNT: Segurança Elétrica em Decorações Luminosas e Extensões Residenciais",
        "url": "https://www.gov.br/inmetro/pt-br",
        "publisher": "INMETRO / Brasil"
      }
    ]
  },
  {
    "num": 261,
    "slug": "assinaturas-e-cobrancas-escondidas-audite-apps-cartoes-e-operadora",
    "file": "docs/artigos/261-assinaturas-cobrancas-escondidas-audite-apps-cartoes.md",
    "publishedAt": "2026-08-30T12:00:00.000Z",
    "metaTitle": "Assinaturas e cobranças escondidas: audite | PratiGuide",
    "metaDescription": "Auditoria de 30 minutos para encontrar e cancelar assinaturas esquecidas em App Store, Google Play, cartões, operadora e débito automático.",
    "targetQuestion": "Como fazer uma auditoria completa de assinaturas e cobranças escondidas na App Store, Google Play, cartões de crédito, operadora e débito automático?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Banco Central do Brasil: Resolução sobre Serviços Essenciais Gratuitos em Conta Corrente",
        "url": "https://www.bcb.gov.br/",
        "publisher": "Banco Central do Brasil"
      },
      {
        "title": "Consumidor.gov.br / Senacon: Cancelamento de Assinaturas e Cobranças Indevidas",
        "url": "https://www.consumidor.gov.br/",
        "publisher": "Senacon / Gov.br"
      },
      {
        "title": "Apple Support & Google Play Help: Cancel or Manage Active Subscriptions",
        "url": "https://support.apple.com/en-us/118428",
        "publisher": "Apple / Google"
      }
    ]
  },
  {
    "num": 262,
    "slug": "monte-o-kit-do-pesquisador-celular-scanner-portatil-e-roteiro-de",
    "file": "docs/artigos/262-monte-kit-pesquisador-celular-scanner-roteiro-visita.md",
    "publishedAt": "2026-09-02T12:00:00.000Z",
    "metaTitle": "Kit do pesquisador na genealogia | PratiGuide",
    "metaDescription": "Monte o kit enxuto do pesquisador para visitas a parentes e arquivos: celular sem flash, apps de scanner, powerbank, lápis e roteiro de visita.",
    "targetQuestion": "O que colocar no kit enxuto do pesquisador genealógico (celular, apps de captura, scanner, anotações e roteiro) para visitas a parentes e arquivos?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "Arquivo Nacional (Brasil): Normas de Consulta Presencial e Reprodução Fotográfica sem Flash",
        "url": "https://www.gov.br/arquivonacional/pt-br",
        "publisher": "Arquivo Nacional"
      },
      {
        "title": "FamilySearch Blog: Organizing Field Research and Digitizing Family Photos Safely",
        "url": "https://www.familysearch.org/en/blog/",
        "publisher": "FamilySearch"
      }
    ]
  },
  {
    "num": 263,
    "slug": "insetos-e-pragas-comecam-em-frestas-vedacao-preventiva-casa-a-casa",
    "file": "docs/artigos/263-insetos-pragas-comecam-frestas-vedacao-preventiva.md",
    "publishedAt": "2026-09-04T12:00:00.000Z",
    "metaTitle": "Vedação preventiva contra insetos e pragas | PratiGuide",
    "metaDescription": "Bloqueie baratas, formigas, escorpiões e pernilongos sem depender só de veneno: ralos click, veda-porta, telas mosquiteiras e frestas sob pias.",
    "targetQuestion": "Como fazer a vedação preventiva cômodo a cômodo contra baratas, formigas, escorpiões e pernilongos usando barreiras físicas sem depender só de veneno?",
    "terms": [
      "manutenção preventiva",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Ministério da Saúde (Brasil): Manual de Controle de Escorpiões e Prevenção Domiciliar",
        "url": "https://www.gov.br/saude/pt-br",
        "publisher": "Ministério da Saúde"
      },
      {
        "title": "Fiocruz / Instituto Oswaldo Cruz: Prevenção Física contra Aedes aegypti e Vetores Domésticos",
        "url": "https://portal.fiocruz.br/",
        "publisher": "Fiocruz"
      }
    ]
  },
  {
    "num": 264,
    "slug": "caixa-didatica-com-visor-observe-as-abelhas-sem-abrir-a-colonia",
    "file": "docs/artigos/264-caixa-didatica-visor-observe-abelhas-sem-abrir.md",
    "publishedAt": "2026-09-06T12:00:00.000Z",
    "metaTitle": "Caixa didática com visor para abelhas | PratiGuide",
    "metaDescription": "Observe discos de cria e potes de mel sem abrir a colônia usando caixa didática com visor de vidro/acrílico, tampa escura grossa e espécie ideal.",
    "targetQuestion": "Como escolher, montar e usar uma caixa didática com visor transparente para observar abelhas sem ferrão sem abrir a colônia nem estressar o enxame?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Caixas Racionais e Didáticas)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Educação Ambiental e Observação Segura de Abelhas Nativas",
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
