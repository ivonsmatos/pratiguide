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
    "num": 229,
    "slug": "servidor-minecraft-e-de-jogos-em-casa-hospede-para-amigos-com",
    "file": "docs/artigos/229-servidor-minecraft-jogos-casa-amigos.md",
    "publishedAt": "2026-06-17T12:00:00.000Z",
    "metaTitle": "Servidor Minecraft e jogos no homelab | PratiGuide",
    "metaDescription": "Hospede Minecraft, Terraria ou Valheim em casa com Docker, whitelist, backup do mundo e acesso seguro para amigos via Tailscale ou Playit.gg.",
    "targetQuestion": "Como hospedar um servidor de Minecraft e outros jogos em casa no homelab para amigos com segurança, sem abrir portas no roteador e com backup automático?",
    "terms": [
      "homelab",
      "Docker",
      "backup 3-2-1",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "itzg/docker-minecraft-server: Official Documentation and Compose Reference",
        "url": "https://docker-minecraft-server.readthedocs.io/",
        "publisher": "itzg / GitHub"
      },
      {
        "title": "PaperMC Documentation: High-Performance Minecraft Server",
        "url": "https://docs.papermc.io/",
        "publisher": "PaperMC"
      },
      {
        "title": "Tailscale Documentation: Sharing Nodes and ACLs for Private Game Servers",
        "url": "https://tailscale.com/kb/1084/sharing",
        "publisher": "Tailscale"
      },
      {
        "title": "Crafty Controller Documentation: Self-Hosted Minecraft Management Panel",
        "url": "https://docs.craftycontrol.com/",
        "publisher": "Crafty Controller"
      }
    ]
  },
  {
    "num": 230,
    "slug": "automacoes-por-presenca-a-casa-sabe-quem-chegou-sem-rastrear-ninguem",
    "file": "docs/artigos/230-automacoes-presenca-casa-sem-rastrear.md",
    "publishedAt": "2026-06-19T12:00:00.000Z",
    "metaTitle": "Automações por presença sem GPS | PratiGuide",
    "metaDescription": "Configure presença local no Home Assistant via Wi-Fi do roteador, BLE ou PIN da fechadura sem enviar localização GPS 24h para a nuvem.",
    "targetQuestion": "Como criar automações por presença no Home Assistant para a casa saber quem chegou ou saiu sem rastrear ninguém por GPS na nuvem?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Device Tracker, Ping and Person Integrations",
        "url": "https://www.home-assistant.io/integrations/person/",
        "publisher": "Home Assistant"
      },
      {
        "title": "ESPHome Documentation: Bluetooth Proxy for Local BLE Presence",
        "url": "https://esphome.io/components/bluetooth_proxy.html",
        "publisher": "ESPHome"
      },
      {
        "title": "Home Assistant Documentation: Recorder Integration and Privacy Filtering",
        "url": "https://www.home-assistant.io/integrations/recorder/",
        "publisher": "Home Assistant"
      }
    ]
  },
  {
    "num": 231,
    "slug": "privacidade-nas-fotos-localizacao-embutida-exif-que-voce-compartilha",
    "file": "docs/artigos/231-privacidade-fotos-localizacao-embutida-exif.md",
    "publishedAt": "2026-06-21T12:00:00.000Z",
    "metaTitle": "Privacidade nas fotos: EXIF e GPS | PratiGuide",
    "metaDescription": "Entenda como a localização GPS embutida (EXIF) vaza em fotos por e-mail, nuvem e WhatsApp como documento, e aprenda a desligar ou remover.",
    "targetQuestion": "O que são os metadados EXIF e a localização GPS embutida nas fotos do celular, onde eles vazam ao compartilhar e como desativar ou remover?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Privacidade nas Redes Sociais e Compartilhamento de Fotos",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "ExifTool Official Documentation: Reading and Stripping Image Metadata",
        "url": "https://exiftool.org/",
        "publisher": "Phil Harvey / ExifTool"
      },
      {
        "title": "Apple Support: Control Location Information You Share on iPhone",
        "url": "https://support.apple.com/guide/iphone/control-location-information-iph3dd5f9be/ios",
        "publisher": "Apple"
      },
      {
        "title": "EFF Surveillance Self-Defense: Keeping Your Photos and Metadata Private",
        "url": "https://ssd.eff.org/",
        "publisher": "Electronic Frontier Foundation"
      }
    ]
  },
  {
    "num": 232,
    "slug": "validar-uma-lenda-de-familia-indio-nobre-ou-fugitivo-va-as-fontes",
    "file": "docs/artigos/232-validar-lenda-familia-indio-nobre-fugitivo-fontes.md",
    "publishedAt": "2026-06-24T12:00:00.000Z",
    "metaTitle": "Validar lenda de família com fontes | PratiGuide",
    "metaDescription": "Aprenda a testar histórias orais de família (bisavó índia, nobre ou fugitivo) em certidões, livros paroquiais, listas de bordo e DNA.",
    "targetQuestion": "Como investigar e validar uma lenda ou história oral de família (como ancestral indígena, nobre europeu ou fugitivo) usando documentos históricos e DNA?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "Board for Certification of Genealogists: Genealogical Proof Standard (Oral History vs Primary Sources)",
        "url": "https://bcgcertification.org/ethics-standards/",
        "publisher": "BCG"
      },
      {
        "title": "FamilySearch Wiki: Brazil Genealogy and Evaluating Family Traditions",
        "url": "https://www.familysearch.org/en/wiki/Brazil_Genealogy",
        "publisher": "FamilySearch"
      },
      {
        "title": "Biblioteca Nacional Digital: Hemeroteca Digital Brasileira",
        "url": "https://memoria.bn.gov.br/",
        "publisher": "Fundação Biblioteca Nacional"
      }
    ]
  },
  {
    "num": 233,
    "slug": "banheiro-pequeno-sem-quebra-quebra-trocas-de-alto-impacto-e-baixo",
    "file": "docs/artigos/233-banheiro-pequeno-sem-quebra-quebra-trocas-alto-impacto.md",
    "publishedAt": "2026-06-26T12:00:00.000Z",
    "metaTitle": "Banheiro pequeno sem quebra-quebra | PratiGuide",
    "metaDescription": "Transforme um banheiro pequeno em um fim de semana sem entulho: rejunte, silicone antimofo, LED 4000K, metais padronizados e espelho amplo.",
    "targetQuestion": "Como renovar um banheiro pequeno sem quebra-quebra e com baixo custo focando nas trocas de maior impacto visual e funcional?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 16280: Reforma em Edificações (Intervenções Simples vs Estruturais)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão (Áreas Molhadas e Banheiros)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Quartzolit / Saint-Gobain: Guias Técnicos de Renovação de Rejunte e Silicone Antimofo",
        "url": "https://www.quartzolit.weber/",
        "publisher": "Quartzolit"
      }
    ]
  },
  {
    "num": 234,
    "slug": "quando-a-colonia-enfraquece-diagnostico-por-eliminacao-e-recuperacao",
    "file": "docs/artigos/234-quando-colonia-enfraquece-diagnostico-recuperacao.md",
    "publishedAt": "2026-06-28T12:00:00.000Z",
    "metaTitle": "Colônia fraca: diagnóstico e resgate | PratiGuide",
    "metaDescription": "Salve uma colônia enfraquecida de abelhas sem ferrão com diagnóstico por eliminação (forídeos, fome, órfandade, umidade) e reforço de cria.",
    "targetQuestion": "O que fazer quando uma colônia de abelhas sem ferrão enfraquece: como diagnosticar a causa por eliminação e aplicar o protocolo seguro de recuperação?",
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
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Sanidade, Inimigos Naturais e Recuperação)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "A.B.E.L.H.A.: Manejo Sanitário e Proteção de Colônias de Abelhas Nativas",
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
