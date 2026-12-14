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
    "num": 247,
    "slug": "homelab-com-energia-solar-ou-bateria-o-que-faz-sentido-e-o-que-e",
    "file": "docs/artigos/247-homelab-energia-solar-bateria-faz-sentido.md",
    "publishedAt": "2026-07-29T12:00:00.000Z",
    "metaTitle": "Homelab com energia solar ou bateria | PratiGuide",
    "metaDescription": "Veja quando energia solar off-grid para homelab é exagero e quando nobreak UPS com NUT, Mini-UPS DC 12V ou estação LiFePO4 realmente compensam.",
    "targetQuestion": "Vale a pena alimentar um homelab com energia solar off-grid ou bateria LiFePO4, ou um nobreak UPS bem dimensionado faz mais sentido?",
    "terms": [
      "homelab",
      "NAS",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Network UPS Tools (NUT): Official Documentation for Automated Clean Shutdown",
        "url": "https://networkupstools.org/docs/user-manual.chunked/",
        "publisher": "NUT Project"
      },
      {
        "title": "ANEEL: Tarifas de Energia Elétrica e Microgeração Distribuída no Brasil",
        "url": "https://www.gov.br/aneel/pt-br",
        "publisher": "ANEEL / Brasil"
      }
    ]
  },
  {
    "num": 248,
    "slug": "rede-wi-fi-para-automacao-ssid-separado-para-iot-sem-complicar-a-casa",
    "file": "docs/artigos/248-rede-wifi-automacao-ssid-separado-iot.md",
    "publishedAt": "2026-07-31T12:00:00.000Z",
    "metaTitle": "Rede Wi-Fi para automação e IoT | PratiGuide",
    "metaDescription": "Crie um SSID separado em 2,4 GHz para dispositivos IoT sem complicar a casa: canal fixo, 20 MHz, WPA2-PSK e quando evoluir para VLAN.",
    "targetQuestion": "Como configurar um SSID Wi-Fi separado em 2,4 GHz para dispositivos IoT e automação residencial sem complicar a rede da casa?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Segurança de Redes Domésticas e Dispositivos IoT",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "MetaGeek: Zigbee and Wi-Fi Coexistence (Channel 1, 6, 11 Planning)",
        "url": "https://www.metageek.com/training/resources/zigbee-wifi-coexistence/",
        "publisher": "MetaGeek"
      },
      {
        "title": "OpenWrt Documentation: Guest and IoT Wi-Fi Network Configuration",
        "url": "https://openwrt.org/docs/guide-user/network/wifi/start",
        "publisher": "OpenWrt"
      }
    ]
  },
  {
    "num": 249,
    "slug": "teste-de-phishing-em-familia-aprenda-junto-sem-expor-ninguem",
    "file": "docs/artigos/249-teste-phishing-familia-aprenda-junto-sem-expor.md",
    "publishedAt": "2026-08-02T12:00:00.000Z",
    "metaTitle": "Teste de phishing em família sem expor | PratiGuide",
    "metaDescription": "Proteja pais, filhos e avós contra golpes com um treino leve de 15 minutos usando 5 cenários reais, 4 sinais de alerta e palavra-chave familiar.",
    "targetQuestion": "Como fazer um treino prático de phishing e golpes digitais em família para proteger pais, avós e filhos sem constranger ou expor ninguém?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança para Internet (Golpes e Engenharia Social)",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "Google Jigsaw: Phishing Quiz (Interactive Educational Training)",
        "url": "https://phishingquiz.withgoogle.com/",
        "publisher": "Google Jigsaw"
      },
      {
        "title": "FEBRABAN: Campanha de Prevenção a Golpes Financeiros e Engenharia Social",
        "url": "https://antifraudes.febraban.org.br/",
        "publisher": "FEBRABAN"
      }
    ]
  },
  {
    "num": 250,
    "slug": "arquivo-publico-estadual-o-que-ha-como-agendar-e-como-pedir-copias",
    "file": "docs/artigos/250-arquivo-publico-estadual-agendar-pedir-copias.md",
    "publishedAt": "2026-08-05T12:00:00.000Z",
    "metaTitle": "Arquivo público estadual na genealogia | PratiGuide",
    "metaDescription": "Descubra o que há nos arquivos públicos estaduais brasileiros (imigração, terras, inventários, DEOPS), como agendar visita e pedir cópias.",
    "targetQuestion": "O que existe nos arquivos públicos estaduais brasileiros para pesquisa genealógica, como consultar online, agendar visita e pedir cópias à distância?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "Arquivo Público do Estado de São Paulo (APESP): Repositório Digital e Sala de Consulta",
        "url": "https://www.arquivoestado.sp.gov.br/",
        "publisher": "APESP"
      },
      {
        "title": "Arquivo Público Mineiro (APM): Guia de Fundos e Acervos Digitais",
        "url": "https://www.siaapm.cultura.mg.gov.br/",
        "publisher": "APM"
      },
      {
        "title": "Lei de Arquivos (Brasil, Lei nº 8.159/1991): Direito de Acesso a Documentos Públicos",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l8159.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 251,
    "slug": "preparar-a-casa-para-chuva-forte-telhado-calha-ralo-e-vedacao-em",
    "file": "docs/artigos/251-preparar-casa-chuva-forte-telhado-calha-ralo-vedacao.md",
    "publishedAt": "2026-08-07T12:00:00.000Z",
    "metaTitle": "Preparar a casa para chuva forte | PratiGuide",
    "metaDescription": "Evite goteiras e alagamentos antes dos temporais revisando calhas, telhado por dentro do forro, ralos externos e drenos/silicone das janelas.",
    "targetQuestion": "Como preparar a casa antes da temporada de chuvas fortes revisando telhado, calhas, ralos externos e vedação de janelas sem gastar muito?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 10844: Instalações Prediais de Águas Pluviais (Calhas e Condutores)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações (Coberturas e Impermeabilização)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Defesa Civil (Brasil): Orientações Preventivas para Períodos de Chuvas Intensas",
        "url": "https://www.gov.br/mdr/pt-br/assuntos/protecao-e-defesa-civil",
        "publisher": "Defesa Civil / Gov.br"
      }
    ]
  },
  {
    "num": 252,
    "slug": "abelha-limao-e-pilhagem-como-proteger-colonias-fracas-de-ataques",
    "file": "docs/artigos/252-abelha-limao-pilhagem-proteger-colonias-fracas.md",
    "publishedAt": "2026-08-09T12:00:00.000Z",
    "metaTitle": "Abelha-limão e pilhagem no meliponário | PratiGuide",
    "metaDescription": "Reconheça ataques de abelha-limão pelo cheiro de citral, aplique o resgate com tela respirável e proteja colônias fracas sem usar veneno.",
    "targetQuestion": "Como identificar um ataque de abelha-limão (Lestrimelitta) ou pilhagem no meliponário e proteger colônias fracas de abelhas sem ferrão sem usar veneno?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "meliponário",
      "jataí"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Abelha-limão e Pilhagem)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Biologia de Lestrimelitta e Manejo Defensivo sem Inseticidas",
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
