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
    "num": 320,
    "categorySlug": "homelab-self-hosting-nas",
    "slug": "disco-do-raid-falhou-troca-e-reconstrucao-do-array-sem-perder-dados",
    "file": "docs/artigos/320-disco-raid-falhou-troca-reconstrucao-array.md",
    "publishedAt": "2027-01-20T12:00:00.000Z",
    "metaTitle": "Disco do RAID falhou: troca e reconstrução | PratiGuide",
    "metaDescription": "Troque um HD com falha em RAID ou ZFS sem puxar o disco errado: confira backup, identifique o serial, evite SMR e acompanhe o rebuild com segurança.",
    "targetQuestion": "Como trocar um disco que falhou no RAID ou ZFS e reconstruir o array sem perder dados nem puxar a gaveta errada?",
    "terms": [
      "RAID",
      "homelab",
      "NAS",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "OpenZFS Documentation: Replacing a Failed Device and Resilvering",
        "url": "https://openzfs.github.io/openzfs-docs/Basic%20Concepts/RAIDZ.html",
        "publisher": "OpenZFS"
      },
      {
        "title": "Linux RAID Wiki: Replacing a Failed Drive in mdadm",
        "url": "https://raid.wiki.kernel.org/index.php/Replacing_a_failed_drive",
        "publisher": "Linux Kernel Organization"
      }
    ]
  },
  {
    "num": 321,
    "categorySlug": "automacao-residencial-local-sem-nuvem",
    "slug": "desligar-ferro-e-forno-esquecidos-seguranca-com-tomada-monitorada",
    "file": "docs/artigos/321-desligar-ferro-forno-esquecidos-tomada-monitorada.md",
    "publishedAt": "2027-01-22T12:00:00.000Z",
    "metaTitle": "Desligar ferro e forno esquecidos no HA | PratiGuide",
    "metaDescription": "Configure desligamento automático local para ferro e forno elétrico com tomada inteligente 16A/20A e medição de potência no Home Assistant sem nuvem.",
    "targetQuestion": "Como desligar automaticamente ferro de passar e forno elétrico esquecidos usando tomada inteligente local no Home Assistant sem risco elétrico?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Docs: Numeric State Trigger and Safety Automations",
        "url": "https://www.home-assistant.io/docs/automation/trigger/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "ABNT NBR 14136: Plugues e Tomadas para Uso Doméstico (10 A e 20 A)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      }
    ]
  },
  {
    "num": 322,
    "categorySlug": "seguranca-digital-pratica",
    "slug": "compras-em-live-de-rede-social-pague-com-seguranca-fora-do-impulso",
    "file": "docs/artigos/322-compras-live-rede-social-seguranca-fora-impulso.md",
    "publishedAt": "2027-01-24T12:00:00.000Z",
    "metaTitle": "Compras em live: pague com segurança | PratiGuide",
    "metaDescription": "Evite golpes em lives no Instagram e TikTok: checklist de 90 segundos para validar perfil, CNPJ, cartão virtual temporário e contestar pagamentos.",
    "targetQuestion": "Como comprar em lives de redes sociais sem cair em lojas falsas e qual meio de pagamento oferece maior proteção?",
    "terms": [
      "phishing",
      "privacidade",
      "2FA"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança para Compras Online",
        "url": "https://cartilha.cert.br/fasciculos/comercio-eletronico/fasciculo-comercio-eletronico.pdf",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "Banco Central do Brasil: Mecanismo Especial de Devolução (MED) do Pix",
        "url": "https://www.bcb.gov.br/estabilidadefinanceira/pix",
        "publisher": "Banco Central do Brasil"
      }
    ]
  },
  {
    "num": 323,
    "categorySlug": "genealogia-historia-da-familia",
    "slug": "brasileiros-que-viveram-fora-arquivos-consulares-e-registros-no",
    "file": "docs/artigos/323-brasileiros-viveram-fora-arquivos-consulares-exterior.md",
    "publishedAt": "2027-01-27T12:00:00.000Z",
    "metaTitle": "Brasileiros no exterior: arquivos consulares | PratiGuide",
    "metaDescription": "Encontre certidões de brasileiros que viveram fora: busca em livros consulares, traslado no 1º Ofício, Itamaraty e registros civis estrangeiros.",
    "targetQuestion": "Onde pesquisar arquivos consulares e registros civis de antepassados brasileiros que viveram, casaram ou faleceram no exterior?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "Ministério das Relações Exteriores: Serviços Consulares e Registros Civis",
        "url": "https://www.gov.br/mre/pt-br/assuntos/portal-consular",
        "publisher": "Itamaraty / Gov.br"
      },
      {
        "title": "FamilySearch: Catálogo Internacional de Registros Civis e Consulares",
        "url": "https://www.familysearch.org/search/catalog",
        "publisher": "FamilySearch"
      }
    ]
  },
  {
    "num": 324,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "reassentar-o-vaso-sanitario-que-balanca-anel-de-vedacao-e-parafusos",
    "file": "docs/artigos/324-reassentar-vaso-sanitario-balanca-anel-vedacao-parafusos.md",
    "publishedAt": "2027-01-29T12:00:00.000Z",
    "metaTitle": "Vaso sanitário balançando: anel e parafusos | PratiGuide",
    "metaDescription": "Reassente o vaso sanitário que balança em 45 minutos: troque o anel de vedação, instale parafusos de latão ou inox, nivele a base e elimine mau cheiro.",
    "targetQuestion": "Como reassentar um vaso sanitário que balança trocando o anel de vedação e os parafusos sem trincar a louça nem deixar mau cheiro?",
    "terms": [
      "manutenção preventiva",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 16727: Bacia Sanitária e Instalação Segura",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Manuais de Instalação de Bacias Sanitárias e Anel de Vedação (Deca / Celite)",
        "url": "https://www.deca.com.br/",
        "publisher": "Deca / Celite"
      }
    ]
  },
  {
    "num": 325,
    "categorySlug": "meliponicultura-abelhas-sem-ferrao",
    "slug": "xarope-na-medida-certa-concentracao-frequencia-e-o-risco-de-atrair",
    "file": "docs/artigos/325-xarope-medida-certa-concentracao-frequencia-pilhagem.md",
    "publishedAt": "2027-01-31T12:00:00.000Z",
    "metaTitle": "Xarope para abelhas sem ferrão: dose certa | PratiGuide",
    "metaDescription": "Prepare xarope 1:1 para abelhas sem ferrão na dose certa por espécie, escolha o horário ideal e evite fermentação, forídeos e pilhagem no meliponário.",
    "targetQuestion": "Qual a proporção e frequência corretas do xarope para abelhas sem ferrão sem causar fermentação nem atrair pilhagem e forídeos?",
    "terms": [
      "abelha sem ferrão",
      "meliponicultura",
      "caixa racional"
    ],
    "sources": [
      {
        "title": "Embrapa: Alimentação Artificial Energética para Abelhas sem Ferrão (500 Perguntas)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Manejo e Alimentação de Abelhas Nativas",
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
