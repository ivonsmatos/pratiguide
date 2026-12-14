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
    "num": 241,
    "slug": "certificados-dominio-proprio-e-https-dentro-da-rede-local",
    "file": "docs/artigos/241-certificados-dominio-proprio-https-rede-local.md",
    "publishedAt": "2026-07-15T12:00:00.000Z",
    "metaTitle": "HTTPS e domínio próprio na rede local | PratiGuide",
    "metaDescription": "Configure certificados Let's Encrypt via DNS-01 no Caddy ou Nginx Proxy Manager + AdGuard/Pi-hole para ter HTTPS válido sem abrir portas.",
    "targetQuestion": "Como configurar domínio próprio e certificados HTTPS válidos dentro da rede local do homelab usando DNS-01 sem abrir nenhuma porta no roteador?",
    "terms": [
      "homelab",
      "Docker",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Let's Encrypt Documentation: Challenge Types (DNS-01 Challenge)",
        "url": "https://letsencrypt.org/docs/challenge-types/#dns-01-challenge",
        "publisher": "Let's Encrypt"
      },
      {
        "title": "Caddy Documentation: Automatic HTTPS and DNS Modules",
        "url": "https://caddyserver.com/docs/automatic-https",
        "publisher": "Caddy"
      },
      {
        "title": "Nginx Proxy Manager Documentation: Wildcard Certificates via DNS Challenge",
        "url": "https://nginxproxymanager.com/guide/",
        "publisher": "Nginx Proxy Manager"
      }
    ]
  },
  {
    "num": 242,
    "slug": "chuveiro-boiler-e-aquecedor-no-horario-barato-automacao-com-seguranca",
    "file": "docs/artigos/242-chuveiro-boiler-aquecedor-horario-barato-seguranca.md",
    "publishedAt": "2026-07-17T12:00:00.000Z",
    "metaTitle": "Boiler e aquecedor no horário barato | PratiGuide",
    "metaDescription": "Automatize boiler e apoio elétrico de aquecedor solar com contatora DIN, Home Assistant, ciclo anti-Legionella e medição segura de chuveiro.",
    "targetQuestion": "Como automatizar boiler elétrico e apoio de aquecedor solar no horário barato ou solar com segurança elétrica (contatora) e proteção sanitária?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "ANEEL: Tarifa Branca e Postos Tarifários Residenciais no Brasil",
        "url": "https://www.gov.br/aneel/pt-br/assuntos/tarifas/tarifa-branca",
        "publisher": "ANEEL / Brasil"
      },
      {
        "title": "ABNT NBR 5410: Instalações Elétricas de Baixa Tensão (Circuitos Dedicados e DR)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "WHO / CDC: Legionella Control in Domestic Hot Water Storage Systems",
        "url": "https://www.cdc.gov/control-legionella/",
        "publisher": "CDC"
      }
    ]
  },
  {
    "num": 243,
    "slug": "gerenciar-as-senhas-de-um-familiar-que-faleceu-ou-adoeceu-guia",
    "file": "docs/artigos/243-gerenciar-senhas-familiar-faleceu-adoeceu.md",
    "publishedAt": "2026-07-19T12:00:00.000Z",
    "metaTitle": "Gerenciar senhas de familiar: guia prático | PratiGuide",
    "metaDescription": "Saiba como configurar Contato de Legado (Apple/Google) e acesso de emergência, e o que fazer com celular, bancos e contas após falecimento.",
    "targetQuestion": "Como planejar o acesso de emergência e gerenciar senhas, fotos, celular e contas de um familiar que adoeceu gravemente ou faleceu?",
    "terms": [
      "privacidade",
      "gerenciador de senhas"
    ],
    "sources": [
      {
        "title": "Apple Support: How to add a Legacy Contact for your Apple Account",
        "url": "https://support.apple.com/en-us/102631",
        "publisher": "Apple"
      },
      {
        "title": "Google Account Help: About Inactive Account Manager",
        "url": "https://support.google.com/accounts/answer/3036546",
        "publisher": "Google"
      },
      {
        "title": "Bitwarden Help Center: Emergency Access Setup and Recovery",
        "url": "https://bitwarden.com/help/emergency-access/",
        "publisher": "Bitwarden"
      },
      {
        "title": "Banco Central do Brasil: CCS / Registrato e Sistema Valores a Receber (Falecidos)",
        "url": "https://www.bcb.gov.br/",
        "publisher": "Banco Central do Brasil"
      }
    ]
  },
  {
    "num": 244,
    "slug": "genealogia-e-cidadania-italiana-ou-portuguesa-documentos-e-ordem-certa",
    "file": "docs/artigos/244-genealogia-cidadania-italiana-portuguesa-documentos-ordem.md",
    "publishedAt": "2026-07-22T12:00:00.000Z",
    "metaTitle": "Genealogia e cidadania: ordem dos documentos | PratiGuide",
    "metaDescription": "Economize na cidadania italiana ou portuguesa seguindo a ordem certa: pesquisa simples, assento europeu, CNN, retificações e só depois apostila.",
    "targetQuestion": "Qual é a ordem certa de documentos e etapas na genealogia para cidadania italiana ou portuguesa sem desperdiçar dinheiro com certidões e apostilamentos?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "IRN / Justiça.gov.pt: Nacionalidade Portuguesa para Filhos (Art. 1-C) e Netos (Art. 1-D)",
        "url": "https://justica.gov.pt/Como-obter-nacionalidade-portuguesa",
        "publisher": "Justiça / Portugal"
      },
      {
        "title": "Ministero degli Affari Esteri (Itália): Cittadinanza Italiana (Informações Consulares)",
        "url": "https://www.esteri.it/",
        "publisher": "MAECI / Itália"
      },
      {
        "title": "CNJ (Brasil): Apostila de Haia em Cartórios Brasileiros",
        "url": "https://www.cnj.jus.br/poder-judiciario/relacoes-internacionais/apostila-da-haia/",
        "publisher": "CNJ / Brasil"
      }
    ]
  },
  {
    "num": 245,
    "slug": "area-externa-deck-muro-portao-e-calcada-com-manutencao-em-dia",
    "file": "docs/artigos/245-area-externa-deck-muro-portao-calcada-manutencao.md",
    "publishedAt": "2026-07-24T12:00:00.000Z",
    "metaTitle": "Área externa: deck, muro, portão e calçada | PratiGuide",
    "metaDescription": "Mantenha deck de madeira (stain), muro sem infiltração, portão silencioso sem ferrugem e calçada segura com revisão semestral simples.",
    "targetQuestion": "Como manter deck de madeira, muro externo, portão metálico/automático e calçada em dia evitando infiltrações, ferrugem e reformas caras?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações (Inspeção de Fachadas, Muros e Áreas Externas)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "IPT (Instituto de Pesquisas Tecnológicas): Preservação de Madeiras Expostas ao Tempo",
        "url": "https://www.ipt.br/",
        "publisher": "IPT"
      }
    ]
  },
  {
    "num": 246,
    "slug": "tiuba-jandaira-e-outras-especies-do-nordeste-manejo-regional-comparado",
    "file": "docs/artigos/246-tiuba-jandaira-especies-nordeste-manejo-regional.md",
    "publishedAt": "2026-07-26T12:00:00.000Z",
    "metaTitle": "Tiúba, jandaíra e abelhas do Nordeste | PratiGuide",
    "metaDescription": "Manejo regional comparado no Nordeste para Jandaíra, Uruçu-nordestina e Tiúba: medidas de caixa, sombra, água e adaptação entre chuvas e seca.",
    "targetQuestion": "Como comparar e adaptar o manejo regional de Tiúba, Jandaíra, Uruçu-nordestina e outras abelhas sem ferrão nativas do Nordeste brasileiro?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "meliponário"
    ],
    "sources": [
      {
        "title": "Embrapa Meio-Norte / Semiárido: Criação de Abelhas Nativas (Jandaíra, Uruçu e Tiúba)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "CONAMA: Resolução nº 496/2020 (Espécies de Ocorrência Natural por Região)",
        "url": "https://conama.mma.gov.br/",
        "publisher": "CONAMA / MMA"
      },
      {
        "title": "A.B.E.L.H.A.: Diversidade e Manejo de Abelhas sem Ferrão no Nordeste",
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
