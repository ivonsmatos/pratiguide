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

  return {
    title,
    slug: config.slug,
    excerpt: config.metaDescription,
    publishedAt: config.publishedAt,
    lastFactCheckedAt: '2026-12-08',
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
    num: 175,
    slug: 'paperless-ngx-digitalize-e-encontre-qualquer-documento-em-segundos',
    file: 'docs/artigos/175-paperless-ngx-digitalize-encontre-documento-segundos.md',
    publishedAt: '2026-02-11T12:00:00.000Z',
    metaTitle: 'Paperless-ngx: digitalize seus documentos | PratiGuide',
    metaDescription: 'Instale o Paperless-ngx em Docker com OCR em português, organize notas fiscais, exames e recibos de IRPF sem nuvem e ache qualquer texto em segundos.',
    targetQuestion: 'Como instalar e organizar o Paperless-ngx no homelab com OCR em português para digitalizar e encontrar qualquer documento da família em segundos?',
    terms: ['homelab', 'Docker', 'self-hosting', 'backup 3-2-1', 'NAS'],
    sources: [
      { title: 'Paperless-ngx Official Documentation: Setup and Configuration', url: 'https://docs.paperless-ngx.com/', publisher: 'Paperless-ngx Project' },
      { title: 'Paperless-ngx Documentation: Document Exporter and Backup', url: 'https://docs.paperless-ngx.com/administration/#exporter', publisher: 'Paperless-ngx Project' },
      { title: 'OCRmyPDF Documentation: PDF/A and Tesseract Language Packs', url: 'https://ocrmypdf.readthedocs.io/', publisher: 'OCRmyPDF' },
      { title: 'Receita Federal do Brasil: Guarda de Comprovantes do IRPF', url: 'https://www.gov.br/receitafederal/pt-br', publisher: 'Receita Federal' },
    ],
  },
  {
    num: 176,
    slug: 'automacao-para-idosos-luz-noturna-lembretes-e-botao-de-ajuda-local',
    file: 'docs/artigos/176-automacao-para-idosos-luz-noturna-lembretes-botao-ajuda.md',
    publishedAt: '2026-02-13T12:00:00.000Z',
    metaTitle: 'Automação para idosos: luz e botão local | PratiGuide',
    metaDescription: 'Monte automação local para idosos no Home Assistant sem depender de apps: luz noturna antiqueda, lembretes de remédio e botão físico Zigbee de ajuda.',
    targetQuestion: 'Como montar automações locais práticas e acessíveis para idosos com luz noturna antiqueda, lembretes de remédio e botão físico de ajuda?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'OMS / WHO: Falls Prevention in Older Age and Home Safety', url: 'https://www.who.int/news-room/fact-sheets/detail/falls', publisher: 'OMS / WHO' },
      { title: 'Ministério da Saúde: Caderneta da Pessoa Idosa e Prevenção de Quedas', url: 'https://www.gov.br/saude/pt-br', publisher: 'Ministério da Saúde' },
      { title: 'Home Assistant Companion App: Critical Notifications (iOS & Android)', url: 'https://companion.home-assistant.io/docs/notifications/critical-notifications/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Documentation: Buttons and Presence Sensors', url: 'https://www.zigbee2mqtt.io/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 177,
    slug: 'vpn-quando-protege-quando-e-so-propaganda-e-como-escolher',
    file: 'docs/artigos/177-vpn-quando-protege-quando-propaganda-como-escolher.md',
    publishedAt: '2026-02-15T12:00:00.000Z',
    metaTitle: 'VPN: quando protege e como escolher | PratiGuide',
    metaDescription: 'Entenda o que uma VPN realmente protege, desmonte mitos de propaganda, fuja de VPNs grátis perigosas e escolha um serviço auditado com WireGuard.',
    targetQuestion: 'Quando uma VPN realmente protege sua segurança e privacidade, quais promessas são só propaganda e como escolher um provedor confiável?',
    terms: ['privacidade', 'phishing', 'gerenciador de senhas'],
    sources: [
      { title: 'EFF: Choosing the VPN That Is Right for You', url: 'https://ssd.eff.org/module/choosing-vpn-thats-right-you', publisher: 'EFF' },
      { title: 'Privacy Guides: Independent VPN Criteria and Recommendations', url: 'https://www.privacyguides.org/en/vpn/', publisher: 'Privacy Guides' },
      { title: 'WireGuard Project: Fast, Modern, Secure VPN Tunnel', url: 'https://www.wireguard.com/', publisher: 'WireGuard' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 178,
    slug: 'nomes-de-rua-fazendas-e-sitios-da-familia-patrimonio-que-vira-pista',
    file: 'docs/artigos/178-nomes-rua-fazendas-sitios-familia-patrimonio-pista.md',
    publishedAt: '2026-02-18T12:00:00.000Z',
    metaTitle: 'Ruas, fazendas e sítios na genealogia | PratiGuide',
    metaDescription: 'Use nomes de ruas, fazendas e sítios antigos como pista genealógica: leis municipais, Registro de Imóveis, cartas topográficas do IBGE e terras de 1854.',
    targetQuestion: 'Como usar nomes de ruas, fazendas, sítios e endereços antigos da família como pistas genealógicas para encontrar registros e separar homônimos?',
    terms: ['árvore genealógica', 'ancestral', 'registro civil', 'homônimo'],
    sources: [
      { title: 'IBGE: Portal de Mapas e Cartas Topográficas Históricas do Brasil', url: 'https://portaldemapas.ibge.gov.br/', publisher: 'IBGE' },
      { title: 'ONR: Consulta e Certidões de Registro de Imóveis Eletrônico', url: 'https://registradores.onr.org.br/', publisher: 'ONR' },
      { title: 'APESP: Registros Paroquiais de Terras (Lei de Terras de 1850)', url: 'https://www.arquivoestado.sp.gov.br/', publisher: 'APESP' },
      { title: 'Biblioteca Nacional Digital: Hemeroteca Digital Brasileira', url: 'https://memoria.bn.gov.br/', publisher: 'Biblioteca Nacional' },
    ],
  },
  {
    num: 179,
    slug: 'barulhos-da-casa-estalo-zumbido-e-batida-em-cano-o-que-cada-um-indica',
    file: 'docs/artigos/179-barulhos-casa-estalo-zumbido-batida-cano-o-que-indica.md',
    publishedAt: '2026-02-20T12:00:00.000Z',
    metaTitle: 'Barulhos da casa: estalo, zumbido e cano | PratiGuide',
    metaDescription: 'Saiba o que indica cada barulho em casa: estalo térmico normal, piso soltando, golpe de aríete no cano, gorgolejo no ralo e zumbido elétrico perigoso.',
    targetQuestion: 'O que significam barulhos comuns na casa como estalos no telhado ou piso, batida forte no cano, gorgolejo no ralo e zumbido elétrico?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'ferramentas básicas'],
    sources: [
      { title: 'ABNT NBR 5410: Instalações Elétricas de Baixa Tensão', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 5626: Sistemas Prediais de Água Fria e Água Quente', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 8160: Sistemas Prediais de Esgoto Sanitário', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ANFACER: Guia Técnico de Assentamento e Descolamento de Pisos', url: 'https://www.anfacer.org.br/', publisher: 'ANFACER' },
    ],
  },
  {
    num: 180,
    slug: 'abelhas-nativas-e-agrotoxicos-como-reduzir-riscos-no-seu-entorno',
    file: 'docs/artigos/180-abelhas-nativas-agrotoxicos-reduzir-riscos-entorno.md',
    publishedAt: '2026-02-22T12:00:00.000Z',
    metaTitle: 'Abelhas nativas e agrotóxicos no entorno | PratiGuide',
    metaDescription: 'Proteja suas abelhas sem ferrão contra agrotóxicos, venenos de jardim e fumacê urbano: barreira viva, pasto limpo, diálogo com vizinhos e protocolo seguro.',
    targetQuestion: 'Como reduzir riscos de agrotóxicos, venenos de jardim e fumacê urbano para colônias de abelhas nativas sem ferrão e agir em caso de intoxicação?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa Meio Ambiente: Impactos de Agrotóxicos sobre Polinizadores', url: 'https://www.embrapa.br/busca-de-publicacoes', publisher: 'Embrapa' },
      { title: 'IBAMA: Avaliação de Risco Ambiental de Agrotóxicos para Abelhas', url: 'https://www.gov.br/ibama/pt-br', publisher: 'IBAMA / Gov.br' },
      { title: 'A.B.E.L.H.A.: Boas Práticas para Proteção de Abelhas', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'FAO: Protecting Pollinators from Pesticides', url: 'https://www.fao.org/pollination/en/', publisher: 'FAO / ONU' },
    ],
  },
]

for (const item of batch) {
  const data = parseMarkdownArticle(item.file, item)
  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    where: { slug: { equals: item.slug } },
    limit: 1,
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
