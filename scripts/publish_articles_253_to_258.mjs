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
    "num": 253,
    "slug": "erros-mais-comuns-de-quem-monta-o-primeiro-nas-e-como-evitar-cada-um",
    "file": "docs/artigos/253-erros-comuns-primeiro-nas-como-evitar.md",
    "publishedAt": "2026-08-12T12:00:00.000Z",
    "metaTitle": "Erros comuns ao montar o primeiro NAS | PratiGuide",
    "metaDescription": "Evite os 7 erros clássicos do primeiro NAS: confundir RAID com backup, discos SMR, falta de UPS, calor no armário e portas abertas na internet.",
    "targetQuestion": "Quais são os erros mais comuns de quem monta o primeiro NAS caseiro e como evitar cada um desde a escolha dos discos até o backup?",
    "terms": [
      "NAS",
      "homelab",
      "backup 3-2-1",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "TrueNAS / OpenZFS Documentation: CMR vs SMR Drives and Pool Scrubbing",
        "url": "https://www.truenas.com/docs/",
        "publisher": "iXsystems / TrueNAS"
      },
      {
        "title": "Backblaze Drive Stats: Hard Drive Failure Rates and Temperature Insights",
        "url": "https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data",
        "publisher": "Backblaze"
      }
    ]
  },
  {
    "num": 254,
    "slug": "quando-usar-wi-fi-zigbee-ou-cabo-no-mesmo-projeto-guia-de-decisao",
    "file": "docs/artigos/254-quando-usar-wifi-zigbee-cabo-guia-decisao.md",
    "publishedAt": "2026-08-14T12:00:00.000Z",
    "metaTitle": "Wi-Fi, Zigbee ou cabo na automação | PratiGuide",
    "metaDescription": "Guia de decisão para combinar cabo Ethernet/PoE, Zigbee/Thread e Wi-Fi 2,4 GHz no mesmo projeto de Home Assistant sem conflito de canais.",
    "targetQuestion": "Quando escolher cabo Ethernet/PoE, Zigbee/Thread ou Wi-Fi 2,4 GHz em um mesmo projeto de automação residencial local?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Local Control, Zigbee and Thread Integrations",
        "url": "https://www.home-assistant.io/integrations/",
        "publisher": "Home Assistant"
      },
      {
        "title": "MetaGeek: Zigbee and Wi-Fi Coexistence Guide (2.4 GHz Channels)",
        "url": "https://www.metageek.com/training/resources/zigbee-wifi-coexistence/",
        "publisher": "MetaGeek"
      }
    ]
  },
  {
    "num": 255,
    "slug": "compras-por-link-de-anuncio-preco-bom-demais-pressa-e-pagamento-fora",
    "file": "docs/artigos/255-compras-link-anuncio-preco-bom-demais-pressa.md",
    "publishedAt": "2026-08-16T12:00:00.000Z",
    "metaTitle": "Compras por link de anúncio: evite golpes | PratiGuide",
    "metaDescription": "Aprenda o teste dos 60 segundos contra lojas falsas em anúncios de Instagram, TikTok e Google: preço surreal, pressa, CNPJ e cartão virtual.",
    "targetQuestion": "Como identificar lojas falsas em links de anúncios pagos no Instagram, TikTok e Google antes de pagar via Pix ou cartão?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "Procon-SP: Lista de Sites Não Recomendados e Compras Online Seguras",
        "url": "https://www.procon.sp.gov.br/",
        "publisher": "Procon-SP"
      },
      {
        "title": "Banco Central do Brasil: Mecanismo Especial de Devolução (MED) no Pix",
        "url": "https://www.bcb.gov.br/estabilidadefinanceira/pix",
        "publisher": "Banco Central do Brasil"
      },
      {
        "title": "Registro.br: Consulta WHOIS de Idade e Titularidade de Domínios .br",
        "url": "https://registro.br/tecnologia/ferramentas/whois/",
        "publisher": "NIC.br / Registro.br"
      }
    ]
  },
  {
    "num": 256,
    "slug": "bibliotecas-e-institutos-historicos-locais-a-fonte-que-o-google-nao",
    "file": "docs/artigos/256-bibliotecas-institutos-historicos-locais-genealogia.md",
    "publishedAt": "2026-08-19T12:00:00.000Z",
    "metaTitle": "Bibliotecas e institutos históricos | PratiGuide",
    "metaDescription": "Destrave sua genealogia em bibliotecas municipais e Institutos Históricos (IHGs): livros locais, jornais antigos, almanaques e acervos físicos.",
    "targetQuestion": "Como pesquisar ancestrais em bibliotecas públicas municipais e Institutos Históricos e Geográficos (IHGs) locais que não estão indexados no Google?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "Instituto Histórico e Geográfico Brasileiro (IHGB): Acervo e Rede de IHGs Estaduais",
        "url": "https://ihgb.org.br/",
        "publisher": "IHGB"
      },
      {
        "title": "IBGE Cidades: Histórico de Formação Administrativa e Municípios-Mãe no Brasil",
        "url": "https://cidades.ibge.gov.br/",
        "publisher": "IBGE"
      },
      {
        "title": "Fundação Biblioteca Nacional: Catálogos e Hemeroteca Digital",
        "url": "https://www.gov.br/bn/pt-br",
        "publisher": "Biblioteca Nacional"
      }
    ]
  },
  {
    "num": 257,
    "slug": "preparar-a-casa-para-o-calor-ventilacao-vedacao-e-sombra-que-funcionam",
    "file": "docs/artigos/257-preparar-casa-calor-ventilacao-vedacao-sombra.md",
    "publishedAt": "2026-08-21T12:00:00.000Z",
    "metaTitle": "Preparar a casa para o calor forte | PratiGuide",
    "metaDescription": "Baixe o calor dentro de casa sem depender só do ar-condicionado: sombra externa, ventilação cruzada noturna, vedação e pintura branca no telhado.",
    "targetQuestion": "Como preparar a casa para ondas de calor forte usando sombreamento externo, ventilação cruzada no horário certo, vedação e manutenção térmica?",
    "terms": [
      "manutenção preventiva",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 15220: Desempenho Térmico de Edificações (Ventilação e Sombreamento)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "PROCEL / Eletrobras: Conforto Térmico e Uso Eficiente de Ar-Condicionado",
        "url": "https://www.procelinfo.com.br/",
        "publisher": "PROCEL"
      }
    ]
  },
  {
    "num": 258,
    "slug": "mel-de-jatai-mandacaia-e-urucu-sabor-cristalizacao-e-armazenamento",
    "file": "docs/artigos/258-mel-jatai-mandacaia-urucu-sabor-cristalizacao-armazenamento.md",
    "publishedAt": "2026-08-23T12:00:00.000Z",
    "metaTitle": "Mel de jataí, mandaçaia e uruçu | PratiGuide",
    "metaDescription": "Compare sabor, fluidez, cristalização e fermentação do mel de jataí, mandaçaia e uruçu, e saiba como armazenar e descristalizar sem estragar.",
    "targetQuestion": "Quais são as diferenças de sabor, umidade e cristalização entre mel de jataí, mandaçaia e uruçu, e como armazenar sem fermentar?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "jataí",
      "mandaçaia"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Qualidade e Conservação do Mel)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "ANVISA / Ministério da Saúde: Alerta sobre Consumo de Mel por Crianças Menores de 1 Ano",
        "url": "https://www.gov.br/anvisa/pt-br",
        "publisher": "ANVISA / Brasil"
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
