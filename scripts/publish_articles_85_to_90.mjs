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
  return { mode: 'normal', text, type: 'text', style: '', detail: 0, format, version: 1 }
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

function parseMarkdownArticle(filePath, config) {
  const raw = readFileSync(filePath, 'utf8')
  if (raw.includes('—')) {
    throw new Error(`Em-dash proibido encontrado em ${filePath}`)
  }

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : config.title

  const directMatch = raw.match(/\*\*Resposta direta:\*\*\s*(.+)$/m)
  const directAnswer = directMatch ? directMatch[1].trim() : ''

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

  const takeawaysRaw = sections.get('O essencial em quatro pontos') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw = sections.get('Perguntas frequentes') || ''
  const faqItems = []
  for (const block of faqRaw.split(/\r?\n###\s+/).filter(Boolean)) {
    const cleaned = block.replace(/^###\s+/, '')
    const nl = cleaned.indexOf('\n')
    if (nl === -1) continue
    const question = cleaned.slice(0, nl).trim()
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
    'O essencial em quatro pontos',
    'Perguntas frequentes',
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
          const headers = rows[0]
          const listItems = rows.slice(1).map((r) =>
            r
              .map((val, idx) => (idx === 0 ? `**${val}**` : `${headers[idx]}: ${val}`))
              .join(' | '),
          )
          currentNodes.push(listNode(listItems, false))
        }
        continue
      }
      if (line.startsWith('- ')) {
        const items = []
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          items.push(lines[i].trim().replace(/^- (?:\[[ xX]\]\s+)?/, ''))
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
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !lines[i].trim().startsWith('- ') &&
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

  const nextStepBody = (sections.get('Próximo passo') || '').trim()
  if (nextStepBody) {
    contentBlocks.push({
      blockType: 'richText',
      body: richText([heading('Próximo passo', 'h2'), paragraph(nextStepBody)]),
    })
  }

  const wordCount = raw.split(/\s+/).filter(Boolean).length
  if (wordCount < 1100) {
    throw new Error(`Artigo #${config.num} curto demais (${wordCount} palavras)`)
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
    num: 85,
    slug: 'rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas',
    file: 'docs/artigos/085-rede-2-5-gbe-em-casa.md',
    publishedAt: '2025-07-16T12:00:00.000Z',
    metaTitle: 'Rede 2,5 GbE em casa para NAS | PratiGuide',
    metaDescription: 'Saiba quando sair do Gigabit para 2,5 GbE acelera seu NAS de verdade, o que comprar sem trocar o roteador, cabos Cat5e e como testar com iperf3.',
    targetQuestion: 'Quando vale a pena atualizar a rede doméstica para 2,5 GbE para acelerar o NAS?',
    terms: ['NAS', 'rede local', 'homelab', 'RAID', 'servidor caseiro', 'self-hosting', 'backup 3-2-1', 'Docker'],
    sources: [
      { title: 'IEEE 802.3bz Standard: 2.5GBASE-T and 5GBASE-T Ethernet over Cat5e/Cat6', url: 'https://standards.ieee.org/', publisher: 'IEEE' },
      { title: 'iPerf3 Official Documentation: Network Bandwidth Measurement Tool', url: 'https://iperf.fr/', publisher: 'iPerf3' },
      { title: 'TrueNAS Documentation: Network Interfaces and Performance Tuning', url: 'https://www.truenas.com/docs/', publisher: 'TrueNAS' },
    ],
  },
  {
    num: 86,
    slug: 'sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande',
    file: 'docs/artigos/086-sensor-de-vazamento-de-agua.md',
    publishedAt: '2025-07-18T12:00:00.000Z',
    metaTitle: 'Sensor de vazamento de água local | PratiGuide',
    metaDescription: 'Proteja móveis e vizinhos com sensores de vazamento de água Zigbee no Home Assistant, alertas críticos noturnos e fechamento automático do registro.',
    targetQuestion: 'Como escolher, posicionar e automatizar sensores de vazamento de água locais no Home Assistant?',
    terms: ['sensor', 'Zigbee', 'Home Assistant', 'automação local', 'sem nuvem', 'Matter', 'Thread', 'MQTT'],
    sources: [
      { title: 'Home Assistant Official Documentation: Critical Notifications and Moisture Sensors', url: 'https://companion.home-assistant.io/docs/notifications/critical-notifications/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Supported Water Leak Sensors and Valve Controllers', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'Sonoff and Aqara Technical Specifications: IP67 Water Leak Detectors', url: 'https://sonoff.tech/', publisher: 'Sonoff / Aqara' },
    ],
  },
  {
    num: 87,
    slug: 'proteja-a-conta-do-banco-limites-notificacoes-e-aparelho-confiavel',
    file: 'docs/artigos/087-proteja-a-conta-do-banco.md',
    publishedAt: '2025-07-20T12:00:00.000Z',
    metaTitle: 'Proteja a conta do banco no celular | PratiGuide',
    metaDescription: 'Blinde sua conta bancária no Brasil: reduza limites de Pix e boleto, ative Modo Rua e alertas, separe o celular de reserva e cadastre no Celular Seguro.',
    targetQuestion: 'Quais travas gratuitas configurar no app do banco e no celular para proteger sua conta contra roubos e golpes?',
    terms: ['golpe do Pix', 'privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'phishing', 'backup', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindagem bancária prática em 5 passos no celular',
      items: [
        { title: 'Passo 1: Reduzir limites de Pix diurno, noturno e de boletos no app', description: 'Aproveite o prazo de 24h a 48h do Banco Central para aumentos como trava real de segurança.' },
        { title: 'Passo 2: Separar a conta do dia a dia da conta de reserva/investimentos', description: 'Deixe reservas e corretoras fora do celular da rua e ative o Modo Rua quando disponível.' },
        { title: 'Passo 3: Ativar alertas instantâneos e ocultar conteúdo na tela bloqueada', description: 'Receba aviso a partir de R$ 1 sem expor códigos SMS de 6 dígitos na tela travada.' },
        { title: 'Passo 4: Ativar PIN no chip SIM (ou eSIM) e Proteção contra Roubo', description: 'Impede uso do seu chip em outro celular e exige biometria fora de locais confiáveis.' },
        { title: 'Passo 5: Cadastrar aparelho e pessoa de confiança no Celular Seguro (Gov.br)', description: 'Permite disparar bloqueio simultâneo de linha, IMEI e bancos participantes em 1 minuto.' },
      ],
    },
    sources: [
      { title: 'Banco Central do Brasil: Regras de Limites de Segurança do Pix', url: 'https://www.bcb.gov.br/', publisher: 'Banco Central do Brasil' },
      { title: 'Ministério da Justiça e Segurança Pública: Programa Celular Seguro', url: 'https://celularseguro.mj.gov.br/', publisher: 'MJSP / Gov.br' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Dispositivos Móveis e Internet Banking', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 88,
    slug: 'cemiterios-como-fonte-lapides-livros-de-sepultamento-e-jazigos',
    file: 'docs/artigos/088-cemiterios-como-fonte-genealogia.md',
    publishedAt: '2025-07-23T12:00:00.000Z',
    metaTitle: 'Cemitérios como fonte genealógica | PratiGuide',
    metaDescription: 'Use lápides, livros de sepultamento e fichas de jazigos perpétuos para descobrir datas, cartórios de óbito e parentes ocultos preservando as pedras.',
    targetQuestion: 'Como pesquisar em cemitérios, livros de sepultamento e jazigos perpétuos para avançar na árvore genealógica?',
    terms: ['árvore genealógica', 'certidão de óbito', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'homônimo'],
    sources: [
      { title: 'FamilySearch Research Wiki: Cemitérios do Brasil e Registros Funerários', url: 'https://www.familysearch.org/pt/wiki/Brasil,_Cemit%C3%A9rios', publisher: 'FamilySearch' },
      { title: 'IPHAN: Diretrizes de Preservação e Conservação de Cemitérios Históricos', url: 'https://www.gov.br/iphan/', publisher: 'IPHAN' },
      { title: 'Find a Grave and BillionGraves: Tombstone Photography and Transcription Practices', url: 'https://www.findagrave.com/', publisher: 'Find a Grave' },
    ],
  },
  {
    num: 89,
    slug: 'goteira-no-telhado-em-dia-de-chuva-localize-a-entrada-real-da-agua',
    file: 'docs/artigos/089-goteira-no-telhado-localizar-entrada.md',
    publishedAt: '2025-07-25T12:00:00.000Z',
    metaTitle: 'Goteira no telhado: achar a entrada | PratiGuide',
    metaDescription: 'Localize a entrada real da goteira pelo forro com segurança sem subir em telhado molhado, identifique calha, rufo ou telha quebrada e repare certo.',
    targetQuestion: 'Como localizar a entrada real de uma goteira no telhado em dia de chuva sem correr riscos?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'vedação', 'ferramentas básicas', 'disjuntor', 'quadro de luz', 'registro de água', 'sifão'],
    sources: [
      { title: 'ABNT NBR 15575 e NBR 15310: Desempenho de Coberturas e Telhados', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Brasilit / Saint-Gobain: Manual Técnico de Manutenção e Segurança em Telhados', url: 'https://www.brasilit.com.br/', publisher: 'Brasilit' },
      { title: 'Ministério do Trabalho e Emprego: Norma Regulamentadora NR-35 (Trabalho em Altura)', url: 'https://www.gov.br/trabalho-e-emprego/', publisher: 'MTE' },
    ],
  },
  {
    num: 90,
    slug: 'plantas-que-alimentam-abelhas-nativas-o-ano-todo-calendario-de',
    file: 'docs/artigos/090-plantas-que-alimentam-abelhas-nativas.md',
    publishedAt: '2025-07-27T12:00:00.000Z',
    metaTitle: 'Plantas para abelhas nativas o ano todo | PratiGuide',
    metaDescription: 'Monte um calendário de floração com plantas para varanda, quintal e sítio que fornecem néctar, pólen e resina para abelhas sem ferrão nas 4 estações.',
    targetQuestion: 'Quais plantas escolher para alimentar abelhas nativas sem ferrão com néctar, pólen e resina o ano todo?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'meliponário', 'colônia', 'caixa racional', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como montar seu jardim meliponícola em 5 passos',
      items: [
        { title: 'Passo 1: Garantir base de floração contínua (manjericão, alecrim, cosmo, amor-agarradinho)', description: 'Plante em grupos da mesma espécie em locais com 4 a 6 horas de sol direto.' },
        { title: 'Passo 2: Cobrir a janela crítica de outono/inverno (aroeira, ora-pro-nóbis, assa-peixe, astrapeia)', description: 'Evita o enfraquecimento das colônias nos meses frios ou secos de escassez.' },
        { title: 'Passo 3: Incluir fontes naturais de resina (aroeira-pimenteira, alecrim-do-campo)', description: 'Fornece matéria-prima limpa para própolis, geoprópolis e defesa da caixa.' },
        { title: 'Passo 4: Fazer podas escalonadas e manter bebedouro raso com pedrinhas', description: 'Troque a água a cada 2 dias contra dengue e evite flores sem inseticidas de viveiro.' },
        { title: 'Passo 5: Manter vasos e galhos a pelo menos 15-20 cm de distância das caixas', description: 'Impede que plantas virem ponte para formigas burlando a barreira física do suporte.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Plantas Melíferas e Pasto Apícola/Meliponícola no Brasil', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Plantas Amigas das Abelhas', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'Instituto de Biociências da USP: Flora Visitada por Abelhas sem Ferrão', url: 'https://www.ib.usp.br/abelhas/', publisher: 'IB-USP' },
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
