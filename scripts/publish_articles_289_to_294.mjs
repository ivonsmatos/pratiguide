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
    "num": 289,
    "slug": "quando-o-homelab-vira-exagero-sinais-de-que-e-hora-de-simplificar",
    "file": "docs/artigos/289-quando-homelab-vira-exagero-hora-simplificar.md",
    "publishedAt": "2026-11-01T12:00:00.000Z",
    "metaTitle": "Quando o homelab vira exagero: simplifique | PratiGuide",
    "metaDescription": "Reconheça os 7 sinais de que seu homelab ficou complexo demais e veja o plano de fim de semana para consolidar hardware, cortar custos e ganhar paz.",
    "targetQuestion": "Quais são os sinais claros de que um homelab virou exagero e como simplificar hardware e serviços sem perder autonomia nem backup?",
    "terms": [
      "homelab",
      "Docker",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "Docker Documentation: Compose File Best Practices for Self-Hosting",
        "url": "https://docs.docker.com/compose/",
        "publisher": "Docker Inc."
      },
      {
        "title": "Proxmox VE Documentation: Backup and Consolidation Guide",
        "url": "https://pve.proxmox.com/pve-docs/",
        "publisher": "Proxmox Server Solutions"
      }
    ]
  },
  {
    "num": 290,
    "slug": "migrar-da-nuvem-para-o-local-sem-perder-rotinas-plano-em-etapas",
    "file": "docs/artigos/290-migrar-nuvem-para-local-sem-perder-rotinas.md",
    "publishedAt": "2026-11-03T12:00:00.000Z",
    "metaTitle": "Migrar automação da nuvem para o local | PratiGuide",
    "metaDescription": "Plano em 5 etapas (4 a 6 semanas) para migrar Alexa, Google Home e Tuya para Home Assistant + Zigbee local sem derrubar rotinas da família.",
    "targetQuestion": "Como migrar uma casa inteligente da nuvem para controle 100% local no Home Assistant em etapas sem quebrar as rotinas da família?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Local Control and Integrations",
        "url": "https://www.home-assistant.io/integrations/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "Connectivity Standards Alliance: Matter and Zigbee Local Operation",
        "url": "https://csa-iot.org/",
        "publisher": "Connectivity Standards Alliance"
      }
    ]
  },
  {
    "num": 291,
    "slug": "o-que-fazer-nas-primeiras-24h-apos-um-vazamento-dos-seus-dados",
    "file": "docs/artigos/291-primeiras-24h-apos-vazamento-dos-seus-dados.md",
    "publishedAt": "2026-11-05T12:00:00.000Z",
    "metaTitle": "Primeiras 24h após vazamento de dados | PratiGuide",
    "metaDescription": "Roteiro de ação nas primeiras 24h após vazamento de dados: ordem certa para trocar senhas, encerrar sessões, bloquear cartões e checar o Registrato.",
    "targetQuestion": "O que fazer nas primeiras 24 horas após descobrir um vazamento dos seus dados pessoais, senhas ou cartão para evitar invasões e golpes?",
    "terms": [
      "privacidade",
      "2FA",
      "phishing"
    ],
    "sources": [
      {
        "title": "Banco Central do Brasil: Registrato (Contas, Chaves Pix e Empréstimos)",
        "url": "https://www.bcb.gov.br/meubc/registrato",
        "publisher": "Banco Central do Brasil"
      },
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança para Internet e Vazamento de Dados",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 292,
    "slug": "celebre-o-que-encontrou-calendario-de-datas-da-familia-para-o-ano-todo",
    "file": "docs/artigos/292-celebre-calendario-datas-familia-ano-todo.md",
    "publishedAt": "2026-11-07T12:00:00.000Z",
    "metaTitle": "Calendário anual de datas da família | PratiGuide",
    "metaDescription": "Transforme sua pesquisa genealógica em um calendário anual com 25 a 40 datas da família, fotos restauradas e micro-histórias para celebrar o ano todo.",
    "targetQuestion": "Como criar um calendário anual de datas e memórias da família a partir da pesquisa genealógica para compartilhar de forma leve e envolvente?",
    "terms": [
      "árvore genealógica",
      "ancestral"
    ],
    "sources": [
      {
        "title": "FamilySearch Blog: Creative Ways to Share Family History with Relatives",
        "url": "https://www.familysearch.org/en/blog/",
        "publisher": "FamilySearch"
      },
      {
        "title": "Library of Congress: Personal Archiving and Preserving Family Photographs",
        "url": "https://www.digitalpreservation.gov/personalarchiving/",
        "publisher": "Library of Congress"
      }
    ]
  },
  {
    "num": 293,
    "slug": "fotografe-antes-durante-e-depois-documentacao-que-salva-qualquer",
    "file": "docs/artigos/293-fotografe-antes-durante-depois-documentacao-reparo.md",
    "publishedAt": "2026-11-09T12:00:00.000Z",
    "metaTitle": "Fotografe antes, durante e depois do reparo | PratiGuide",
    "metaDescription": "Documente reparos e reformas com fotos antes, durante (com trena na parede aberta), etiquetas de tintas/peças e depois para evitar erros e prejuízo.",
    "targetQuestion": "Como fotografar antes, durante e depois de reparos domésticos para evitar erros de remontagem, mapear canos e fios e comprovar garantias?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações e Registro Histórico de Intervenções",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Código de Defesa do Consumidor (Lei 8.078/1990): Garantia de Serviços",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 294,
    "slug": "meliponario-em-apartamento-e-varanda-o-que-e-viavel-legal-e-silencioso",
    "file": "docs/artigos/294-meliponario-apartamento-varanda-viavel-legal.md",
    "publishedAt": "2026-11-11T12:00:00.000Z",
    "metaTitle": "Meliponário em apartamento e varanda | PratiGuide",
    "metaDescription": "Saiba o que é viável, silencioso e legal para criar abelhas sem ferrão (jataí ou mirim) em varanda: CONAMA 496/2020, condomínio, sol, vento e flores.",
    "targetQuestion": "É viável e legal criar abelhas nativas sem ferrão em apartamento e varanda, quais espécies funcionam melhor e quais cuidados tomar com o condomínio?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Resolução CONAMA nº 496/2020: Uso e Manejo Sustentável das Abelhas-Nativas-sem-Ferrão",
        "url": "https://www.in.gov.br/en/web/dou/-/resolucao-conama-n-496-de-19-de-agosto-de-2020-273218995",
        "publisher": "CONAMA / Ministério do Meio Ambiente"
      },
      {
        "title": "Embrapa: Meliponicultura Urbana e Manejo de Abelhas Nativas sem Ferrão",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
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
