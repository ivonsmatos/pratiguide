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
    "num": 265,
    "slug": "documente-seu-homelab-inventario-senhas-de-emergencia-e-diagrama-da",
    "file": "docs/artigos/265-documente-homelab-inventario-senhas-emergencia-diagrama.md",
    "publishedAt": "2026-09-09T12:00:00.000Z",
    "metaTitle": "Documente seu homelab e rede doméstica | PratiGuide",
    "metaDescription": "Monte a documentação enxuta do homelab em 2 horas: tabela de IPs fixos, diagrama de 1 página, etiquetas físicas e Envelope de Emergência.",
    "targetQuestion": "Como documentar um homelab doméstico com inventário de máquinas, diagrama de rede, etiquetas nos cabos e folha física de senhas de emergência?",
    "terms": [
      "homelab",
      "NAS",
      "self-hosting",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "Excalidraw & diagrams.net (draw.io): Open-Source Network Diagramming Tools",
        "url": "https://www.diagrams.net/",
        "publisher": "diagrams.net"
      },
      {
        "title": "Bitwarden / Vaultwarden: Emergency Access and Master Key Recovery Guidelines",
        "url": "https://bitwarden.com/help/emergency-access/",
        "publisher": "Bitwarden"
      }
    ]
  },
  {
    "num": 266,
    "slug": "quarto-de-bebe-temperatura-umidade-e-luz-noturna-monitoradas",
    "file": "docs/artigos/266-quarto-bebe-temperatura-umidade-luz-noturna-monitoradas.md",
    "publishedAt": "2026-09-11T12:00:00.000Z",
    "metaTitle": "Quarto de bebê: clima e luz noturna local | PratiGuide",
    "metaDescription": "Monitore temperatura e umidade perto do berço sem nuvem, crie luz noturna vermelha/âmbar 3% com botão silencioso e siga 5 regras de segurança.",
    "targetQuestion": "Como monitorar temperatura, umidade e luz noturna no quarto do bebê localmente com segurança física, privacidade e zero dependência de nuvem?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Sociedade Brasileira de Pediatria (SBP): Ambiente Seguro para o Sono do Bebê",
        "url": "https://www.sbp.com.br/",
        "publisher": "SBP"
      },
      {
        "title": "American Academy of Pediatrics (AAP): Safe Sleep Environment and Room Temperature Guidelines",
        "url": "https://www.healthychildren.org/",
        "publisher": "AAP"
      }
    ]
  },
  {
    "num": 267,
    "slug": "seguranca-para-quem-vende-online-comprovante-falso-e-golpe-do-motoboy",
    "file": "docs/artigos/267-seguranca-quem-vende-online-comprovante-falso-golpe-motoboy.md",
    "publishedAt": "2026-09-13T12:00:00.000Z",
    "metaTitle": "Segurança para quem vende online | PratiGuide",
    "metaDescription": "Evite comprovante de Pix falso/agendado, e-mail falso de venda aprovada e golpe do motoboy na OLX, Mercado Livre e Marketplace com 5 travas.",
    "targetQuestion": "Como se proteger ao vender online na OLX, Mercado Livre e Marketplace contra comprovante falso, Pix agendado, e-mail fraudulento e golpe do motoboy?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "OLX Brasil Central de Segurança: Golpe do E-mail Falso, Falso Intermediário e Motoboy",
        "url": "https://ajuda.olx.com.br/",
        "publisher": "OLX Brasil"
      },
      {
        "title": "Banco Central do Brasil: Pix Agendado vs. Pix Efetivado e Devolução MED",
        "url": "https://www.bcb.gov.br/estabilidadefinanceira/pix",
        "publisher": "Banco Central do Brasil"
      }
    ]
  },
  {
    "num": 268,
    "slug": "indice-de-nomes-transforme-um-sobrenome-raro-em-vantagem-na-busca",
    "file": "docs/artigos/268-indice-nomes-sobrenome-raro-vantagem-busca.md",
    "publishedAt": "2026-09-16T12:00:00.000Z",
    "metaTitle": "Índice de nomes e sobrenomes raros | PratiGuide",
    "metaDescription": "Use um sobrenome raro (ou do cônjuge/padrinhos) com tabela de grafias e busca aberta na Hemeroteca e FamilySearch para mapear a família.",
    "targetQuestion": "Como usar um índice de nomes e variações de grafia para transformar um sobrenome raro em atalho na pesquisa genealógica?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "homônimo"
    ],
    "sources": [
      {
        "title": "IBGE: Nomes no Brasil (Frequência e Distribuição Geográfica de Nomes)",
        "url": "https://censo2010.ibge.gov.br/nomes/",
        "publisher": "IBGE"
      },
      {
        "title": "FamilySearch Help: Using Wildcards (* and ?) in Historical Record Searches",
        "url": "https://www.familysearch.org/en/help/helpcenter/article/how-do-i-use-wildcards-in-search",
        "publisher": "FamilySearch"
      }
    ]
  },
  {
    "num": 269,
    "slug": "agua-feche-o-registro-certo-mapa-hidraulico-da-sua-casa-em-1-hora",
    "file": "docs/artigos/269-agua-feche-registro-certo-mapa-hidraulico-casa.md",
    "publishedAt": "2026-09-18T12:00:00.000Z",
    "metaTitle": "Mapa hidráulico da casa em 1 hora | PratiGuide",
    "metaDescription": "Saiba qual registro fecha cada cômodo, a caixa d'água e o cavalete em segundos: teste, destrave e etiquete tudo em 1 hora antes de um vazamento.",
    "targetQuestion": "Como montar o mapa hidráulico da casa em 1 hora testando e etiquetando os registros de água fria, quente, caixa d'água e cavalete?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5626: Sistemas Prediais de Água Fria e Água Quente (Registros de Gaveta e Manutenção)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Deca / Docol: Manuais Técnicos de Operação e Manutenção de Registros de Gaveta e Pressão",
        "url": "https://www.deca.com.br/",
        "publisher": "Deca"
      }
    ]
  },
  {
    "num": 270,
    "slug": "troca-de-rainha-e-orfas-sinais-de-colonia-sem-rainha-e-o-que-fazer",
    "file": "docs/artigos/270-troca-rainha-orfas-sinais-colonia-sem-rainha.md",
    "publishedAt": "2026-09-20T12:00:00.000Z",
    "metaTitle": "Troca de rainha e colônia órfã | PratiGuide",
    "metaDescription": "Identifique sinais reais de colônia órfã sem caçar a rainha e saiba como resgatar Melipona (disco maduro) vs. Jataí/Mirins (com realeira).",
    "targetQuestion": "Como identificar se uma colônia de abelhas sem ferrão está órfã e qual é o manejo correto para troca de rainha em Melipona e Jataí/Mirins?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "jataí",
      "mandaçaia"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Biologia da Rainha e Orfandade)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Determinação de Castas em Melipona e Trigonini (Realeiras)",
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
