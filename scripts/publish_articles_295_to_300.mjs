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
    "num": 295,
    "slug": "projeto-final-homelab-completo-e-barato-para-backup-midia-e-automacao",
    "file": "docs/artigos/295-projeto-final-homelab-completo-barato-backup-midia-automacao.md",
    "publishedAt": "2026-11-13T12:00:00.000Z",
    "metaTitle": "Projeto final: homelab completo e barato | PratiGuide",
    "metaDescription": "Monte um homelab completo e econômico em 1 mini PC com Proxmox, Home Assistant, Immich, Jellyfin, Pi-hole, Tailscale e backup 3-2-1 testado.",
    "targetQuestion": "Como montar um projeto final de homelab completo, barato e econômico em um único mini PC para backup 3-2-1, mídia, fotos e automação residencial?",
    "terms": [
      "homelab",
      "Proxmox",
      "Docker",
      "backup 3-2-1",
      "Home Assistant"
    ],
    "sources": [
      {
        "title": "Proxmox VE Documentation: Virtual Machines and Backups",
        "url": "https://pve.proxmox.com/pve-docs/",
        "publisher": "Proxmox Server Solutions"
      },
      {
        "title": "Immich and Jellyfin Official Self-Hosting Documentation",
        "url": "https://immich.app/docs/overview/introduction",
        "publisher": "Immich / Jellyfin"
      }
    ]
  },
  {
    "num": 296,
    "slug": "casa-inteligente-que-qualquer-pessoa-consegue-usar-botoes-fisicos",
    "file": "docs/artigos/296-casa-inteligente-qualquer-pessoa-usa-botoes-fisicos.md",
    "publishedAt": "2026-11-15T12:00:00.000Z",
    "metaTitle": "Casa inteligente fácil com botões físicos | PratiGuide",
    "metaDescription": "Projete uma casa inteligente que visitas, idosos e crianças usam sem app: interruptores físicos com fallback, botões Zigbee e modo manual.",
    "targetQuestion": "Como projetar uma casa inteligente com interruptores e botões físicos que qualquer morador, criança, idoso ou visita consiga usar sem tutorial?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Automations, Helpers and Physical Controls",
        "url": "https://www.home-assistant.io/docs/automation/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "Zigbee2MQTT Documentation: Wireless Buttons and Power-On Behavior",
        "url": "https://www.zigbee2mqtt.io/",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 297,
    "slug": "checklist-anual-de-seguranca-digital-renove-senhas-backups-e-acessos",
    "file": "docs/artigos/297-checklist-anual-seguranca-digital-senhas-backups-acessos.md",
    "publishedAt": "2026-11-17T12:00:00.000Z",
    "metaTitle": "Checklist anual de segurança digital | PratiGuide",
    "metaDescription": "Checklist anual de 90 minutos: revise senhas reutilizadas, códigos de 2FA/passkeys, apps OAuth, teste backups reais, cheque o Registrato e plano familiar.",
    "targetQuestion": "Qual é o checklist anual completo de segurança digital para revisar senhas, 2FA, backups, sessões antigas e acessos sem complicação?",
    "terms": [
      "privacidade",
      "2FA",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "NIST SP 800-63B: Digital Identity Guidelines and Password Hygiene",
        "url": "https://pages.nist.gov/800-63-4/sp800-63b.html",
        "publisher": "NIST"
      },
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança para Internet",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 298,
    "slug": "projeto-final-dossie-completo-de-um-ancestral-da-certidao-a-historia",
    "file": "docs/artigos/298-projeto-final-dossie-completo-ancestral-certidao-historia.md",
    "publishedAt": "2026-11-19T12:00:00.000Z",
    "metaTitle": "Projeto final: dossiê completo de ancestral | PratiGuide",
    "metaDescription": "Monte um dossiê completo de um ancestral em 3 a 6 páginas: linha do tempo, certidões primárias, fotos legendadas, biografia, fontes e PDF/A.",
    "targetQuestion": "Como montar um dossiê genealógico completo de um ancestral, reunindo certidões, linha do tempo, fotos, biografia e citações verificáveis?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "Board for Certification of Genealogists: Genealogy Standards",
        "url": "https://bcgcertification.org/learning/standards/",
        "publisher": "BCG"
      },
      {
        "title": "Library of Congress: Sustainability of Digital Formats (PDF/A and TIFF)",
        "url": "https://www.loc.gov/preservation/digital/formats/",
        "publisher": "Library of Congress"
      }
    ]
  },
  {
    "num": 299,
    "slug": "projeto-final-revisao-completa-da-casa-em-um-fim-de-semana-comodo-a",
    "file": "docs/artigos/299-projeto-final-revisao-completa-casa-fim-semana-comodo.md",
    "publishedAt": "2026-11-21T12:00:00.000Z",
    "metaTitle": "Revisão completa da casa em 1 fim de semana | PratiGuide",
    "metaDescription": "Roteiro cômodo a cômodo para revisar elétrica, hidráulica, áreas molhadas, esquadrias e estoque de materiais em um fim de semana sem obra grande.",
    "targetQuestion": "Como fazer uma revisão preventiva completa da casa em um único fim de semana, cômodo a cômodo, priorizando segurança, água, elétrica e reparos rápidos?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações e Inspeções Preventivas",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão (Teste de DR)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 300,
    "slug": "troca-de-experiencias-como-encontrar-meliponicultores-e-associacoes",
    "file": "docs/artigos/300-troca-experiencias-meliponicultores-associacoes.md",
    "publishedAt": "2026-11-23T12:00:00.000Z",
    "metaTitle": "Como encontrar meliponicultores e associações | PratiGuide",
    "metaDescription": "Encontre associações de meliponicultura, cursos presenciais e criadores sérios na sua região, evite armadilhas e fortaleça a rede local de abelhas nativas.",
    "targetQuestion": "Como encontrar meliponicultores sérios, cursos presenciais e associações confiáveis de abelhas sem ferrão na sua região?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura no Brasil e Redes de Criadores",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Associação Brasileira de Estudos das Abelhas",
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
