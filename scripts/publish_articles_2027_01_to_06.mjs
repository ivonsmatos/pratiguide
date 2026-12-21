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
    "num": 302,
    "categorySlug": "homelab-self-hosting-nas",
    "slug": "wireguard-no-homelab-vpn-propria-para-acessar-sua-rede-de-qualquer",
    "file": "docs/artigos/302-wireguard-homelab-vpn-propria-acessar-rede.md",
    "publishedAt": "2026-12-09T12:00:00.000Z",
    "metaTitle": "WireGuard no homelab: VPN própria em casa | PratiGuide",
    "metaDescription": "Monte uma VPN própria com WireGuard e wg-easy no Docker para acessar seu homelab, NAS e Home Assistant fora de casa sem expor painéis.",
    "targetQuestion": "Como configurar o WireGuard no homelab com wg-easy em Docker para acessar a rede doméstica com segurança de qualquer lugar?",
    "terms": [
      "homelab",
      "Docker",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "WireGuard Official Documentation: Fast, Modern, Secure VPN Tunnel",
        "url": "https://www.wireguard.com/",
        "publisher": "WireGuard"
      },
      {
        "title": "wg-easy Project: The easiest way to run WireGuard VPN + Web-based Admin UI",
        "url": "https://github.com/wg-easy/wg-easy",
        "publisher": "wg-easy"
      }
    ]
  },
  {
    "num": 303,
    "categorySlug": "automacao-residencial-local-sem-nuvem",
    "slug": "zigbee2mqtt-ou-zha-qual-integracao-zigbee-escolher-no-home-assistant",
    "file": "docs/artigos/303-zigbee2mqtt-ou-zha-integracao-home-assistant.md",
    "publishedAt": "2026-12-11T12:00:00.000Z",
    "metaTitle": "Zigbee2MQTT ou ZHA no Home Assistant | PratiGuide",
    "metaDescription": "Comparativo direto entre Zigbee2MQTT (Z2M) e ZHA no Home Assistant: compatibilidade com Tuya/Aqara, estabilidade, OTA, MQTT e qual escolher.",
    "targetQuestion": "Qual integração Zigbee escolher no Home Assistant: ZHA nativo ou Zigbee2MQTT, e quais diferenças importam na prática?",
    "terms": [
      "Home Assistant",
      "Zigbee",
      "automação local"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Zigbee Home Automation (ZHA)",
        "url": "https://www.home-assistant.io/integrations/zha/",
        "publisher": "Home Assistant / Open Home Foundation"
      },
      {
        "title": "Zigbee2MQTT Official Documentation and Supported Devices Database",
        "url": "https://www.zigbee2mqtt.io/",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 304,
    "categorySlug": "seguranca-digital-pratica",
    "slug": "falso-funcionario-do-banco-recolhendo-cartao-como-o-golpe-funciona",
    "file": "docs/artigos/304-falso-funcionario-banco-recolhendo-cartao-golpe.md",
    "publishedAt": "2026-12-13T12:00:00.000Z",
    "metaTitle": "Golpe do falso funcionário recolhendo cartão | PratiGuide",
    "metaDescription": "Entenda como funciona o golpe do motoboy recolhendo cartão cortado com chip intacto, os 6 sinais de alerta, como proteger idosos e o que fazer.",
    "targetQuestion": "Como funciona o golpe do falso funcionário do banco recolhendo cartão em casa e como se proteger e agir caso aconteça?",
    "terms": [
      "privacidade",
      "phishing"
    ],
    "sources": [
      {
        "title": "Febraban: Guia Antifraude e Alerta sobre o Golpe do Motoboy / Falso Funcionário",
        "url": "https://antifraudes.febraban.org.br/",
        "publisher": "FEBRABAN"
      },
      {
        "title": "Banco Central do Brasil: Orientações para Prevenção a Golpes Financeiros",
        "url": "https://www.bcb.gov.br/cidadaniafinanceira",
        "publisher": "Banco Central do Brasil"
      }
    ]
  },
  {
    "num": 305,
    "categorySlug": "genealogia-historia-da-familia",
    "slug": "livros-de-batismo-digitalizados-como-navegar-pagina-a-pagina-sem-se",
    "file": "docs/artigos/305-livros-batismo-digitalizados-navegar-pagina-a-pagina.md",
    "publishedAt": "2026-12-16T12:00:00.000Z",
    "metaTitle": "Como navegar livros de batismo digitalizados | PratiGuide",
    "metaDescription": "Aprenda a achar livros paroquiais no catálogo, chegar ao ano certo em 5 cliques com busca binária, usar índices antigos e manter diário de busca.",
    "targetQuestion": "Como navegar em livros de batismo digitalizados no FamilySearch página a página sem se perder e localizar ancestrais mais rápido?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "FamilySearch"
    ],
    "sources": [
      {
        "title": "FamilySearch Research Wiki: Brazil Church Records and Catalog Navigation",
        "url": "https://www.familysearch.org/en/wiki/Brazil_Church_Records",
        "publisher": "FamilySearch"
      },
      {
        "title": "IBGE Cidades: Histórico e Formação Administrativa dos Municípios Brasileiros",
        "url": "https://cidades.ibge.gov.br/",
        "publisher": "IBGE"
      }
    ]
  },
  {
    "num": 306,
    "categorySlug": "reparo-domestico-manutencao-da-casa",
    "slug": "caixa-de-gordura-entupida-limpeza-periodica-sem-espalhar-sujeira-na",
    "file": "docs/artigos/306-caixa-gordura-entupida-limpeza-periodica-cozinha.md",
    "publishedAt": "2026-12-18T12:00:00.000Z",
    "metaTitle": "Caixa de gordura: limpeza sem sujeira | PratiGuide",
    "metaDescription": "Passo a passo limpo para destampar e limpar a caixa de gordura em 25 minutos, descartar corretamente sem soda cáustica e evitar entupimentos.",
    "targetQuestion": "Como fazer a limpeza periódica da caixa de gordura sem espalhar sujeira na cozinha e com que frequência repetir a manutenção?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "ABNT NBR 8160: Sistemas Prediais de Esgoto Sanitário e Caixas de Gordura",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "SABESP / Companhias de Saneamento: Uso Correto da Rede de Esgoto e Caixa de Gordura",
        "url": "https://www.sabesp.com.br/",
        "publisher": "SABESP"
      }
    ]
  },
  {
    "num": 307,
    "categorySlug": "meliponicultura-abelhas-sem-ferrao",
    "slug": "caixa-modelo-inpa-ou-nordestina-medidas-certas-para-cada-especie",
    "file": "docs/artigos/307-caixa-modelo-inpa-ou-nordestina-medidas-certas-para-cada-especie.md",
    "publishedAt": "2026-12-20T12:00:00.000Z",
    "metaTitle": "Caixa INPA ou nordestina: medidas por espécie | PratiGuide",
    "metaDescription": "Compare caixa racional modelo INPA vertical e nordestina horizontal com tabela de medidas internas e espessura de madeira para cada abelha nativa.",
    "targetQuestion": "Qual escolher entre caixa modelo INPA e nordestina para abelhas sem ferrão, e quais são as medidas internas corretas para cada espécie?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Caixas Racionais e Dimensões para Abelhas Nativas sem Ferrão",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "INPA / GPA: Manual Tecnológico de Criação de Abelhas sem Ferrão (Modelo INPA)",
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
        ...data,
        category: categoryId,
        author: authorId,
      },
      draft: false,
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
        ...data,
        slug: item.slug,
        category: categoryId,
        author: authorId,
      },
      draft: false,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  }

  console.log('ARTICLE_PUBLISHED:', {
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
