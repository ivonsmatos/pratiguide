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
    "num": 308,
    "categorySlug": "homelab-self-hosting-nas",
    "slug": "chaves-ssh-e-acesso-sem-senha-fraca-seguranca-nos-servidores-de-casa",
    "file": "docs/artigos/308-chaves-ssh-acesso-sem-senha-fraca-homelab.md",
    "publishedAt": "2026-12-23T12:00:00.000Z",
    "metaTitle": "Chaves SSH Ed25519 no homelab sem senha | PratiGuide",
    "metaDescription": "Configure chaves SSH Ed25519 nos servidores Linux de casa, desative login por senha sem se trancar fora e organize seus acessos no ~/.ssh/config.",
    "targetQuestion": "Como configurar chaves SSH Ed25519 e desativar login por senha fraca nos servidores do homelab com segurança?",
    "terms": [
      "homelab",
      "Proxmox",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "OpenSSH Manual: ssh-keygen and sshd_config Security Options",
        "url": "https://www.openssh.com/manual.html",
        "publisher": "OpenSSH Project"
      },
      {
        "title": "Ubuntu Server Documentation: OpenSSH Server Key-Based Authentication",
        "url": "https://ubuntu.com/server/docs/openssh-server",
        "publisher": "Canonical / Ubuntu"
      }
    ]
  },
  {
    "num": 309,
    "categorySlug": "automacao-residencial-local-sem-nuvem",
    "slug": "sensor-de-presenca-mmwave-a-luz-que-nao-apaga-com-voce-parado-no-sofa",
    "file": "docs/artigos/309-sensor-presenca-mmwave-luz-nao-apaga-sofa.md",
    "publishedAt": "2026-12-25T12:00:00.000Z",
    "metaTitle": "Sensor de presença mmWave no Home Assistant | PratiGuide",
    "metaDescription": "Use sensor de presença mmWave no Home Assistant para a luz não apagar com você parado no sofá ou escritório, calibrando distância, lux e falsos disparos.",
    "targetQuestion": "Como escolher, posicionar e calibrar um sensor de presença mmWave no Home Assistant para que a luz não apague com você parado?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Presence Detection and Binary Sensors",
        "url": "https://www.home-assistant.io/integrations/binary_sensor/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "Zigbee2MQTT: Supported mmWave Presence Sensors and Calibration Parameters",
        "url": "https://www.zigbee2mqtt.io/supported-devices/",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 310,
    "categorySlug": "seguranca-digital-pratica",
    "slug": "clonagem-de-whatsapp-pelo-codigo-sms-o-golpe-do-anuncio-e-a",
    "file": "docs/artigos/310-clonagem-whatsapp-codigo-sms-golpe-anuncio.md",
    "publishedAt": "2026-12-27T12:00:00.000Z",
    "metaTitle": "Clonagem de WhatsApp por SMS: proteção | PratiGuide",
    "metaDescription": "Entenda o golpe do anúncio que clona WhatsApp pelo código SMS, blinde sua conta com PIN em 2 etapas e siga o roteiro de recuperação em 20 minutos.",
    "targetQuestion": "Como funciona a clonagem de WhatsApp pelo código SMS no golpe do anúncio, como se proteger com PIN e como recuperar a conta?",
    "terms": [
      "privacidade",
      "2FA",
      "phishing"
    ],
    "sources": [
      {
        "title": "WhatsApp Help Center: Confirmação em Duas Etapas e Recuperação de Conta Roubada",
        "url": "https://faq.whatsapp.com/",
        "publisher": "WhatsApp / Meta"
      },
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança e Proteção em Mensageiros",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 311,
    "categorySlug": "genealogia-historia-da-familia",
    "slug": "hemeroteca-digital-gratuita-jornais-antigos-para-achar-obituarios-e",
    "file": "docs/artigos/311-hemeroteca-digital-gratuita-jornais-antigos.md",
    "publishedAt": "2026-12-30T12:00:00.000Z",
    "metaTitle": "Hemeroteca Digital: jornais antigos grátis | PratiGuide",
    "metaDescription": "Pesquise grátis na Hemeroteca Digital da Biblioteca Nacional para achar obituários, missas de 7º dia, casamentos e editais usando filtros e grafias antigas.",
    "targetQuestion": "Como pesquisar na Hemeroteca Digital gratuita da Biblioteca Nacional para encontrar obituários, casamentos e editais de ancestrais?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "Fundação Biblioteca Nacional: Hemeroteca Digital Brasileira",
        "url": "https://bndigital.bn.gov.br/hemeroteca-digital/",
        "publisher": "Fundação Biblioteca Nacional"
      },
      {
        "title": "FamilySearch Research Wiki: Brazil Newspapers and Historical Archives",
        "url": "https://www.familysearch.org/en/wiki/Brazil_Newspapers",
        "publisher": "FamilySearch"
      }
    ]
  },
  {
    "num": 312,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "valvula-de-descarga-vazando-sem-parar-troca-do-reparo-interno-completo",
    "file": "docs/artigos/312-valvula-descarga-vazando-troca-reparo-interno.md",
    "publishedAt": "2027-01-01T12:00:00.000Z",
    "metaTitle": "Válvula de descarga vazando: troque o reparo | PratiGuide",
    "metaDescription": "Troque o reparo interno completo da válvula de descarga (Hydra ou Docol) sem quebrar azulejo, feche o registro certo e elimine o vazamento no vaso.",
    "targetQuestion": "Como trocar o reparo interno completo de uma válvula de descarga vazando sem parar (Hydra ou Docol) sem quebrar a parede?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "ABNT NBR 15857: Válvula de Descarga para Limpeza de Bacias Sanitárias",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Manuais Técnicos de Manutenção de Válvulas de Descarga (Hydra / Docol)",
        "url": "https://www.docol.com.br/",
        "publisher": "Docol / Hydra"
      }
    ]
  },
  {
    "num": 313,
    "categorySlug": "meliponicultura-abelhas-sem-ferrao",
    "slug": "temperatura-dentro-da-colonia-termometro-sombra-e-isolamento-da-caixa",
    "file": "docs/artigos/313-temperatura-dentro-colonia-termometro-sombra-isolamento.md",
    "publishedAt": "2027-01-03T12:00:00.000Z",
    "metaTitle": "Temperatura na colônia de abelhas sem ferrão | PratiGuide",
    "metaDescription": "Mantenha o ninho das abelhas sem ferrão entre 28 e 33 °C usando madeira grossa, telhado duplo com vão de ar, termômetro externo e proteção no frio.",
    "targetQuestion": "Qual é a temperatura ideal dentro da colônia de abelhas sem ferrão e como proteger a caixa no calor forte e no frio sem estressar o ninho?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Termorregulação e Manejo Climático de Abelhas Nativas sem Ferrão",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "INPA / GPA: Boas Práticas de Sombreamento e Conforto Térmico no Meliponário",
        "url": "https://www.gov.br/inpa/pt-br",
        "publisher": "INPA"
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
