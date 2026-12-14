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
    "num": 283,
    "slug": "rotina-mensal-de-manutencao-do-homelab-em-menos-de-uma-hora",
    "file": "docs/artigos/283-rotina-mensal-manutencao-homelab-menos-uma-hora.md",
    "publishedAt": "2026-10-20T12:00:00.000Z",
    "metaTitle": "Rotina mensal do homelab em menos de 1 hora | PratiGuide",
    "metaDescription": "Checklist cronometrado de 60 minutos para manter seu homelab saudável: SMART e ZFS scrub, espaço em disco, teste de restore 3-2-1, updates e nobreak.",
    "targetQuestion": "Qual é a rotina mensal prática em menos de uma hora para manter um homelab estável, atualizado e com backups realmente recuperáveis?",
    "terms": [
      "homelab",
      "backup 3-2-1",
      "SMART",
      "ZFS",
      "Docker"
    ],
    "sources": [
      {
        "title": "Proxmox VE Documentation: Backup, Restore and Storage Health",
        "url": "https://pve.proxmox.com/pve-docs/",
        "publisher": "Proxmox Server Solutions"
      },
      {
        "title": "smartmontools: S.M.A.R.T. Monitoring and Self-Tests for HDDs and SSDs",
        "url": "https://www.smartmontools.org/",
        "publisher": "smartmontools"
      }
    ]
  },
  {
    "num": 284,
    "slug": "do-zero-ao-util-em-um-fim-de-semana-5-automacoes-locais-para-comecar",
    "file": "docs/artigos/284-do-zero-ao-util-fim-semana-5-automacoes-locais.md",
    "publishedAt": "2026-10-22T12:00:00.000Z",
    "metaTitle": "5 automações locais em um fim de semana | PratiGuide",
    "metaDescription": "Saia do zero no Home Assistant + Zigbee em um fim de semana com 5 automações locais úteis: luz noturna, alerta de porta, vazamento, clima e botão boa-noite.",
    "targetQuestion": "Quais são as 5 melhores automações residenciais locais para implementar do zero em um único fim de semana usando Home Assistant e Zigbee?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Getting Started and Automations",
        "url": "https://www.home-assistant.io/docs/automation/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "Zigbee2MQTT Documentation: Supported Devices and Coordinator Setup",
        "url": "https://www.zigbee2mqtt.io/",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 285,
    "slug": "auditoria-de-permissoes-no-android-e-iphone-em-20-minutos",
    "file": "docs/artigos/285-auditoria-permissoes-android-iphone-20-minutos.md",
    "publishedAt": "2026-10-24T12:00:00.000Z",
    "metaTitle": "Auditoria de permissões no Android e iPhone | PratiGuide",
    "metaDescription": "Revise permissões no Android e iPhone em 20 minutos: remova apps antigos, corte localização contínua, limite fotos e verifique Acessibilidade e perfis.",
    "targetQuestion": "Como fazer uma auditoria completa de permissões no Android e no iPhone em 20 minutos sem quebrar os aplicativos do dia a dia?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Android Help: Change App Permissions and Special Access on Android",
        "url": "https://support.google.com/android/answer/9431959",
        "publisher": "Google Support"
      },
      {
        "title": "Apple Support: Control Access to Information in Apps on iPhone",
        "url": "https://support.apple.com/guide/iphone/control-access-to-information-in-apps-iph251e92810/ios",
        "publisher": "Apple Inc."
      }
    ]
  },
  {
    "num": 286,
    "slug": "cronograma-de-pesquisa-por-geracao-metas-realistas-para-um-ano-inteiro",
    "file": "docs/artigos/286-cronograma-pesquisa-por-geracao-metas-um-ano.md",
    "publishedAt": "2026-10-26T12:00:00.000Z",
    "metaTitle": "Cronograma de pesquisa genealógica anual | PratiGuide",
    "metaDescription": "Organize sua pesquisa genealógica por geração em 4 trimestres (2 a 3h/semana): entrevistas, bisavós em cartório, trisavós na igreja e entrega à família.",
    "targetQuestion": "Como montar um cronograma anual realista de pesquisa genealógica por geração com metas trimestrais para avançar sem perder o foco?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "FamilySearch Research Wiki: Brazil Genealogy and Record Types",
        "url": "https://www.familysearch.org/en/wiki/Brazil_Genealogy",
        "publisher": "FamilySearch"
      },
      {
        "title": "Biblioteca Nacional: Hemeroteca Digital Brasileira",
        "url": "https://bndigital.bn.gov.br/hemeroteca-digital/",
        "publisher": "Fundação Biblioteca Nacional"
      }
    ]
  },
  {
    "num": 287,
    "slug": "pequenos-reparos-que-evitam-obra-grande-os-10-sinais-para-agir-cedo",
    "file": "docs/artigos/287-pequenos-reparos-evitam-obra-grande-10-sinais.md",
    "publishedAt": "2026-10-28T12:00:00.000Z",
    "metaTitle": "10 sinais de reparo que evitam obra grande | PratiGuide",
    "metaDescription": "Identifique 10 sinais precoces na casa (rejunte, silicone, flexível oxidado, calha, tomada quente e cupim) e resolva barato antes de virar obra cara.",
    "targetQuestion": "Quais são os 10 sinais precoces na casa que exigem pequeno reparo imediato para evitar infiltrações, curtos e obras grandes?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações e Requisitos para o Sistema de Gestão",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão e Segurança em Tomadas",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 288,
    "slug": "agua-para-as-abelhas-bebedouro-seguro-que-nao-afoga-nem-atrai-dengue",
    "file": "docs/artigos/288-agua-para-abelhas-bebedouro-seguro-sem-dengue.md",
    "publishedAt": "2026-10-30T12:00:00.000Z",
    "metaTitle": "Bebedouro seguro para abelhas sem dengue | PratiGuide",
    "metaDescription": "Monte um bebedouro seguro para abelhas sem ferrão com pedras de pouso ou sistema de pavio, evitando afogamento e focos do mosquito Aedes aegypti.",
    "targetQuestion": "Como fazer um bebedouro seguro para abelhas nativas sem ferrão que evite afogamento das operárias e não vire foco do mosquito da dengue?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Manejo e Água no Meliponário (500 Perguntas, 500 Respostas)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "Ministério da Saúde (Brasil): Prevenção e Ciclo do Aedes aegypti",
        "url": "https://www.gov.br/saude/pt-br/assuntos/saude-de-a-z/d/dengue",
        "publisher": "Ministério da Saúde / Gov.br"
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
