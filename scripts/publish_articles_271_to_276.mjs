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
    "num": 271,
    "slug": "desligar-a-nuvem-aos-poucos-migracao-em-etapas-sem-perder-arquivos",
    "file": "docs/artigos/271-desligar-nuvem-aos-poucos-migracao-etapas-sem-perder.md",
    "publishedAt": "2026-09-23T12:00:00.000Z",
    "metaTitle": "Desligar a nuvem aos poucos sem perder nada | PratiGuide",
    "metaDescription": "Migre fotos, documentos e senhas da nuvem para o homelab em 4 fases com sobreposição de 30 dias, Immich, Nextcloud e backup 3-2-1 validado.",
    "targetQuestion": "Como sair do Google Fotos, iCloud e Google Drive aos poucos migrando para o homelab em etapas seguras sem perder arquivos nem metadados?",
    "terms": [
      "homelab",
      "NAS",
      "backup 3-2-1",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Immich & immich-go: Preserving Google Takeout Metadata During Self-Hosted Migration",
        "url": "https://immich.app/docs/",
        "publisher": "Immich Project"
      },
      {
        "title": "Rclone Documentation: Verified Cloud-to-Local Sync and Checksums",
        "url": "https://rclone.org/docs/",
        "publisher": "Rclone"
      }
    ]
  },
  {
    "num": 272,
    "slug": "pet-sozinho-em-casa-camera-local-dispenser-e-alertas-de-latido-e",
    "file": "docs/artigos/272-pet-sozinho-casa-camera-local-dispenser-alertas.md",
    "publishedAt": "2026-09-25T12:00:00.000Z",
    "metaTitle": "Pet sozinho em casa com automação local | PratiGuide",
    "metaDescription": "Monitore cães e gatos em casa sem nuvem: câmera RTSP local, alerta de calor com ar/ventilador, alerta de latidos e comedouro com redundância.",
    "targetQuestion": "Como usar automação local (câmera RTSP sem nuvem, sensor de temperatura, alerta de latidos e comedouro com bateria) para cuidar do pet sozinho em casa?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Frigate NVR Documentation: Local Audio Detection (Bark) and RTSP Cameras",
        "url": "https://docs.frigate.video/",
        "publisher": "Frigate NVR"
      },
      {
        "title": "CFMV (Conselho Federal de Medicina Veterinária): Bem-Estar Animal e Conforto Térmico Domiciliar",
        "url": "https://www.cfmv.gov.br/",
        "publisher": "CFMV"
      }
    ]
  },
  {
    "num": 273,
    "slug": "dois-numeros-dois-e-mails-separar-vida-pessoal-compras-e-banco",
    "file": "docs/artigos/273-dois-numeros-dois-emails-separar-vida-compras-banco.md",
    "publishedAt": "2026-09-27T12:00:00.000Z",
    "metaTitle": "Dois números e dois e-mails para segurança | PratiGuide",
    "metaDescription": "Separe bancos e Gov.br em um E-mail Cofre, use aliases para compras e entenda como um chip secundário reduz spam, vazamentos e phishing.",
    "targetQuestion": "Como separar vida pessoal, compras online e contas bancárias usando dois e-mails, aliases e um segundo número de celular sem complicar o dia a dia?",
    "terms": [
      "privacidade",
      "gerenciador de senhas"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Compartimentalização de Contas, E-mails e Proteção contra SIM Swap",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "SimpleLogin / Proton: Using Email Aliases to Isolate Store Data Breaches",
        "url": "https://simplelogin.io/docs/",
        "publisher": "SimpleLogin"
      }
    ]
  },
  {
    "num": 274,
    "slug": "do-registro-ao-relato-escreva-a-historia-de-um-ancestral-em-1-pagina",
    "file": "docs/artigos/274-do-registro-ao-relato-escreva-historia-ancestral-1-pagina.md",
    "publishedAt": "2026-09-30T12:00:00.000Z",
    "metaTitle": "Escreva a história de um ancestral em 1 pág. | PratiGuide",
    "metaDescription": "Transforme certidões frias em um relato humano de 1 página usando 5 blocos simples, detalhes escondidos nos documentos e rodapé de fontes.",
    "targetQuestion": "Como transformar certidões e datas genealógicas em um relato envolvente e fiel de 1 página sobre a vida de um ancestral para a família guardar?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "FamilySearch Blog: Turning Research Facts into Compelling Short Family Stories",
        "url": "https://www.familysearch.org/en/blog/",
        "publisher": "FamilySearch"
      },
      {
        "title": "Board for Certification of Genealogists: Citing Sources Clearly in Family Narratives",
        "url": "https://bcgcertification.org/",
        "publisher": "BCG"
      }
    ]
  },
  {
    "num": 275,
    "slug": "energia-mapa-eletrico-da-casa-circuito-por-circuito-sem-chute",
    "file": "docs/artigos/275-energia-mapa-eletrico-casa-circuito-por-circuito.md",
    "publishedAt": "2026-10-02T12:00:00.000Z",
    "metaTitle": "Mapa elétrico da casa circuito por circuito | PratiGuide",
    "metaDescription": "Mapeie seu quadro de luz em 1 hora sem abrir fiação: teste disjuntor por disjuntor, identifique DR e DPS e cole uma legenda limpa na tampa.",
    "targetQuestion": "Como montar o mapa elétrico da casa circuito por circuito em 1 hora com segurança, sem abrir a fiação do quadro de luz?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão (Identificação de Circuitos, DR e DPS)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Abracopel (Associação Brasileira de Conscientização para os Perigos da Eletricidade): Segurança no Quadro Elétrico",
        "url": "https://abracopel.org/",
        "publisher": "Abracopel"
      }
    ]
  },
  {
    "num": 276,
    "slug": "producao-de-propolis-de-mandacaia-coleta-racional-sem-prejudicar-a",
    "file": "docs/artigos/276-producao-propolis-mandacaia-coleta-racional.md",
    "publishedAt": "2026-10-04T12:00:00.000Z",
    "metaTitle": "Própolis de mandaçaia: coleta racional | PratiGuide",
    "metaDescription": "Aprenda a coletar geoprópolis de mandaçaia sem prejudicar a colônia usando tela coletora superior na estação quente e o truque do freezer.",
    "targetQuestion": "Como coletar geoprópolis (própolis) de mandaçaia de forma racional usando tela coletora sem resfriar nem prejudicar a colônia?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "mandaçaia"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Geoprópolis e Coleta Racional)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Produtos das Abelhas sem Ferrão e Boas Práticas de Manejo",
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
