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
    "num": 223,
    "slug": "plex-ou-jellyfin-ou-emby-qual-servidor-de-midia-combina-com-sua-casa",
    "file": "docs/artigos/223-plex-jellyfin-emby-servidor-midia-casa.md",
    "publishedAt": "2026-06-03T12:00:00.000Z",
    "metaTitle": "Plex, Jellyfin ou Emby: qual escolher | PratiGuide",
    "metaDescription": "Compare Plex, Jellyfin e Emby para o servidor de mídia em casa: custo, transcodificação por GPU, apps em Smart TV, privacidade e hardware.",
    "targetQuestion": "Plex, Jellyfin ou Emby: qual servidor de mídia doméstico combina melhor com cada casa em termos de custo, privacidade, transcodificação e aplicativos de TV?",
    "terms": [
      "NAS",
      "homelab",
      "Docker",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Jellyfin Official Documentation: Hardware Acceleration and Media Naming",
        "url": "https://jellyfin.org/docs/general/administration/hardware-acceleration/",
        "publisher": "Jellyfin Project"
      },
      {
        "title": "Plex Support: Using Hardware-Accelerated Streaming and Local Auth",
        "url": "https://support.plex.tv/articles/115002178853-using-hardware-accelerated-streaming/",
        "publisher": "Plex"
      },
      {
        "title": "Emby Documentation: Hardware Acceleration and Emby Premiere Features",
        "url": "https://emby.media/support/articles/Hardware-Acceleration-Overview.html",
        "publisher": "Emby"
      },
      {
        "title": "Intel Quick Sync Video: Codec Support Reference for Home Media Servers",
        "url": "https://www.intel.com/",
        "publisher": "Intel"
      }
    ]
  },
  {
    "num": 224,
    "slug": "nomear-dispositivos-e-comodos-do-jeito-certo-desde-o-primeiro-dia",
    "file": "docs/artigos/224-nomear-dispositivos-comodos-jeito-certo.md",
    "publishedAt": "2026-06-05T12:00:00.000Z",
    "metaTitle": "Nomear dispositivos no Home Assistant | PratiGuide",
    "metaDescription": "Aprenda a padronizar nomes de cômodos, dispositivos, entity_id e automações no Home Assistant e Zigbee2MQTT sem quebrar nada ao escalar.",
    "targetQuestion": "Como nomear dispositivos, cômodos, entity_id e automações no Home Assistant e Zigbee2MQTT desde o primeiro dia para evitar retrabalho?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Organizing with Areas, Labels and Categories",
        "url": "https://www.home-assistant.io/docs/organizing/",
        "publisher": "Home Assistant"
      },
      {
        "title": "Home Assistant Documentation: Customizing Entities and Entity IDs",
        "url": "https://www.home-assistant.io/docs/configuration/customizing-devices/",
        "publisher": "Home Assistant"
      },
      {
        "title": "Zigbee2MQTT Documentation: Renaming Devices and Updating Home Assistant Entity IDs",
        "url": "https://www.zigbee2mqtt.io/guide/usage/mqtt_topics_and_messages.html",
        "publisher": "Zigbee2MQTT"
      }
    ]
  },
  {
    "num": 225,
    "slug": "como-apagar-de-verdade-um-celular-notebook-ou-hd-antes-de-vender",
    "file": "docs/artigos/225-como-apagar-celular-notebook-hd-antes-vender.md",
    "publishedAt": "2026-06-07T12:00:00.000Z",
    "metaTitle": "Como apagar celular, notebook ou HD | PratiGuide",
    "metaDescription": "Guia prático para apagar de verdade iPhone, Android, Windows, Mac, SSD e HD antes de vender ou doar sem deixar dados recuperáveis nem travas.",
    "targetQuestion": "Como apagar de verdade um celular (iPhone ou Android), notebook (Windows ou Mac), SSD ou HD antes de vender ou doar sem risco de recuperação de dados?",
    "terms": [
      "privacidade",
      "backup 3-2-1"
    ],
    "sources": [
      {
        "title": "NIST SP 800-88 Rev. 1: Guidelines for Media Sanitization",
        "url": "https://csrc.nist.gov/publications/detail/sp/800-88/rev-1/final",
        "publisher": "NIST"
      },
      {
        "title": "Apple Support: What to do before you sell, give away, or trade in your iPhone or Mac",
        "url": "https://support.apple.com/en-us/109511",
        "publisher": "Apple"
      },
      {
        "title": "Google Android Help: Reset your Android device to factory settings",
        "url": "https://support.google.com/android/answer/6088915",
        "publisher": "Google"
      },
      {
        "title": "Microsoft Support: Reset your PC and Remove a Device from your Microsoft Account",
        "url": "https://support.microsoft.com/en-us/windows/recovery-options-in-windows-31ce2444-7de3-818c-d626-e3b5a3024da5",
        "publisher": "Microsoft"
      }
    ]
  },
  {
    "num": 226,
    "slug": "datas-que-nao-batem-idade-errada-em-censo-certidao-tardia-e-batismo",
    "file": "docs/artigos/226-datas-nao-batem-idade-errada-censo-certidao-batismo.md",
    "publishedAt": "2026-06-10T12:00:00.000Z",
    "metaTitle": "Datas que não batem na genealogia | PratiGuide",
    "metaDescription": "Entenda por que idades divergem entre batismo, censo, certidão tardia e óbito, e aprenda a avaliar fontes e documentar datas na árvore.",
    "targetQuestion": "Por que datas e idades não batem entre batismo, censo, certidão tardia e óbito na genealogia, e como definir qual fonte é mais confiável?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil",
      "homônimo"
    ],
    "sources": [
      {
        "title": "Board for Certification of Genealogists: Genealogical Proof Standard (Evidence Analysis)",
        "url": "https://bcgcertification.org/ethics-standards/",
        "publisher": "BCG"
      },
      {
        "title": "FamilySearch Wiki: Evaluating Genealogical Evidence and Conflicting Dates",
        "url": "https://www.familysearch.org/en/wiki/Analyze_the_Evidence",
        "publisher": "FamilySearch"
      },
      {
        "title": "Lei de Registros Públicos (Brasil, Lei nº 6.015/1973): Registro Civil e Registro Tardio",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l6015compilada.htm",
        "publisher": "Planalto / Brasil"
      }
    ]
  },
  {
    "num": 227,
    "slug": "reparo-em-imovel-alugado-o-que-e-do-inquilino-o-que-e-do-proprietario",
    "file": "docs/artigos/227-reparo-imovel-alugado-inquilino-proprietario.md",
    "publishedAt": "2026-06-12T12:00:00.000Z",
    "metaTitle": "Reparo em imóvel alugado: quem paga | PratiGuide",
    "metaDescription": "Veja o que é responsabilidade do inquilino e do proprietário pela Lei do Inquilinato em 18 situações reais, benfeitorias e vistoria inicial.",
    "targetQuestion": "Em um imóvel alugado no Brasil, quais reparos são responsabilidade do inquilino e quais são do proprietário segundo a Lei do Inquilinato?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo"
    ],
    "sources": [
      {
        "title": "Lei do Inquilinato (Lei nº 8.245/1991, Arts. 22, 23 e 35): Obrigações do Locador e do Locatário",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l8245.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "Código Civil Brasileiro (Lei nº 10.406/2002, Art. 96): Classificação das Benfeitorias",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "Procon-SP / Secovi-SP: Guia Prático de Locação Residencial e Vistoria de Imóveis",
        "url": "https://www.procon.sp.gov.br/",
        "publisher": "Procon-SP"
      }
    ]
  },
  {
    "num": 228,
    "slug": "calendario-anual-do-meliponario-manejo-mes-a-mes-para-sua-regiao",
    "file": "docs/artigos/228-calendario-anual-meliponario-manejo-mes-a-mes.md",
    "publishedAt": "2026-06-14T12:00:00.000Z",
    "metaTitle": "Calendário anual do meliponário | PratiGuide",
    "metaDescription": "Calendário anual de manejo na meliponicultura adaptado por região do Brasil: floradas, divisões, colheita responsável e proteção na entressafra.",
    "targetQuestion": "Como montar o calendário anual de manejo do meliponário mês a mês adaptado ao clima, chuvas e floradas de cada região do Brasil?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "meliponário",
      "jataí",
      "mandaçaia"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Manejo Sazonal e Pasto Meliponícola)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Calendário de Floradas e Conservação de Abelhas Nativas no Brasil",
        "url": "https://abelha.org.br/",
        "publisher": "A.B.E.L.H.A."
      },
      {
        "title": "CONAMA: Resolução nº 496/2020 (Manejo Sustentável de Abelhas-Nativas-sem-Ferrão)",
        "url": "https://conama.mma.gov.br/",
        "publisher": "CONAMA / MMA"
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
