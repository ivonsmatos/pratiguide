import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI
    .replace('@db:', '@127.0.0.1:')
    .replace('@postgres:', '@127.0.0.1:')
} else {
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
    lastFactCheckedAt: '2026-12-07',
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
    num: 49,
    slug: 'jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade',
    file: 'docs/artigos/049-jellyfin-em-casa.md',
    publishedAt: '2025-04-23T12:00:00.000Z',
    metaTitle: 'Jellyfin em casa sem mensalidade | PratiGuide',
    metaDescription: 'Monte sua biblioteca de mídia gratuita e 100% local com Jellyfin via Docker, organize pastas, ative Intel Quick Sync e assista na TV.',
    targetQuestion: 'Como instalar e configurar o Jellyfin no homelab para ter sua biblioteca de mídia sem mensalidade?',
    terms: ['homelab', 'self-hosting', 'Docker', 'NAS', 'rede local', 'servidor caseiro', 'backup 3-2-1', 'RAID'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 4 passos para subir o Jellyfin no homelab',
      items: [
        { title: 'Passo 1: Organizar pastas de filmes, séries e vídeos da família', description: 'Use Nome (Ano)/Nome (Ano).mkv e legendas .pt-BR.srt para metadados perfeitos.' },
        { title: 'Passo 2: Criar compose.yaml com volumes :ro e /dev/dri', description: 'Monte mídia como somente leitura e libere Intel Quick Sync se disponível.' },
        { title: 'Passo 3: Concluir assistente em http://IP:8096', description: 'Crie usuário administrador, aponte bibliotecas e configure transcodificação QSV/VAAPI.' },
        { title: 'Passo 4: Instalar o app Jellyfin na TV e usar VPN fora de casa', description: 'Assista em Direct Play na rede local e use Tailscale/WireGuard em viagens.' },
      ],
    },
    sources: [
      { title: 'Jellyfin Official Documentation: Docker & Hardware Acceleration', url: 'https://jellyfin.org/docs/', publisher: 'Jellyfin' },
      { title: 'Jellyfin Media Organization & Naming Guidelines', url: 'https://jellyfin.org/docs/general/server/media/movies/', publisher: 'Jellyfin' },
      { title: 'Jellyfin Clients & Smart TV Compatibility List', url: 'https://jellyfin.org/downloads/clients/', publisher: 'Jellyfin' },
    ],
  },
  {
    num: 50,
    slug: 'tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz',
    file: 'docs/artigos/050-tomadas-com-medicao-de-energia.md',
    publishedAt: '2025-04-25T12:00:00.000Z',
    metaTitle: 'Tomadas com medição de energia | PratiGuide',
    metaDescription: 'Meça o consumo real em Watts e kWh no Home Assistant, descubra o vilão da conta de luz e receba aviso quando a máquina de lavar terminar.',
    targetQuestion: 'Como usar tomadas inteligentes com medição de energia para descobrir o que mais gasta luz em casa?',
    terms: ['automação local', 'Zigbee', 'Home Assistant', 'sem nuvem', 'sensor', 'Matter', 'Thread', 'MQTT'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como auditar sua conta de luz com 2 tomadas inteligentes em 4 passos',
      items: [
        { title: 'Passo 1: Conferir amperagem (10 A vs 16 A / 20 A) e protocolo local', description: 'Nunca use adaptador para pino grosso; prefira Zigbee 3.0 ou Shelly/ESPHome.' },
        { title: 'Passo 2: Fazer rodízio de 7 dias na geladeira e nos suspeitos', description: 'Multiplique o kWh semanal por 4,3 e pela tarifa real da sua fatura.' },
        { title: 'Passo 3: Adicionar entidades kWh ao Painel de Energia do Home Assistant', description: 'Acompanhe o gasto em reais por dia e mês direto no gráfico nativo.' },
        { title: 'Passo 4: Criar o alerta da máquina de lavar pela queda de potência', description: 'Dispare notificação quando cair abaixo de 5 W por 5 minutos contínuos.' },
      ],
    },
    sources: [
      { title: 'Home Assistant: Home Energy Management Documentation', url: 'https://www.home-assistant.io/docs/energy/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT: Energy Monitoring Smart Plugs', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'ANEEL: Entendendo a Conta de Energia e Tarifas Residenciais', url: 'https://www.gov.br/aneel', publisher: 'ANEEL' },
    ],
  },
  {
    num: 51,
    slug: 'wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer',
    file: 'docs/artigos/051-wi-fi-publico-hotel-aeroporto.md',
    publishedAt: '2025-04-27T12:00:00.000Z',
    metaTitle: 'Wi-Fi público: o que fazer e evitar | PratiGuide',
    metaDescription: 'Entenda os riscos reais de Wi-Fi de hotel e aeroporto, quando usar 4G/5G ou VPN, como ajustar o firewall e bloquear portais falsos.',
    targetQuestion: 'O que fazer e o que nunca fazer ao usar Wi-Fi público em hotéis, cafés e aeroportos?',
    terms: ['VPN', 'privacidade', 'phishing', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'backup', 'golpe do Pix'],
    sources: [
      { title: 'CERT.br: Cartilha de Segurança (Redes Sem Fio e Mobilidade)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'FTC Consumer Advice: Are Public Wi-Fi Networks Safe?', url: 'https://consumer.ftc.gov/articles/are-public-wi-fi-networks-safe', publisher: 'FTC' },
      { title: 'CISA: Cybersecurity Tips for Travel & Public Networks', url: 'https://www.cisa.gov/', publisher: 'CISA' },
    ],
  },
  {
    num: 52,
    slug: 'imigracao-alema-e-pomerana-igrejas-colonias-e-livros-de-membros',
    file: 'docs/artigos/052-imigracao-alema-e-pomerana.md',
    publishedAt: '2025-04-30T12:00:00.000Z',
    metaTitle: 'Imigração alemã e pomerana: fontes | PratiGuide',
    metaDescription: 'Encontre livros de igrejas luteranas e católicas, listas de Hamburgo, Projeto Imigrantes do ES e arquivos europeus para antepassados alemães e pomeranos.',
    targetQuestion: 'Onde pesquisar livros de igrejas, colônias e listas de embarque da imigração alemã e pomerana?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    sources: [
      { title: 'APEES: Projeto Imigrantes do Espírito Santo', url: 'https://ape.es.gov.br/', publisher: 'Arquivo Público do ES' },
      { title: 'Meyers Gazetteer: Localidades Históricas do Império Alemão', url: 'https://www.meyersgaz.org/', publisher: 'Meyers Gazetteer' },
      { title: 'Matricula Online: Livros Paroquiais Europeus Gratuitos', url: 'https://data.matricula-online.eu/', publisher: 'Matricula Online' },
      { title: 'Szukaj w Archiwach: Arquivos Estatais da Polônia (Antiga Pomerânia)', url: 'https://www.szukajwarchiwach.gov.pl/', publisher: 'Archiwa Państwowe' },
    ],
  },
  {
    num: 53,
    slug: 'porta-emperrando-rangendo-ou-batendo-ajuste-de-dobradica-e-fechadura',
    file: 'docs/artigos/053-porta-emperrando-rangendo-ou-batendo.md',
    publishedAt: '2025-05-02T12:00:00.000Z',
    metaTitle: 'Porta emperrando ou rangendo: ajuste | PratiGuide',
    metaDescription: 'Conserte porta raspando no chão, rangendo ou que não tranca ajustando dobradiça superior, furo espanado, contratesta e lubrificação correta.',
    targetQuestion: 'Como ajustar uma porta emperrando, rangendo ou com fechadura desalinhada em casa?',
    terms: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo', 'vedação', 'disjuntor', 'quadro de luz', 'registro de água', 'sifão'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Sequência rápida para alinhar porta arriada e silenciar dobradiças',
      items: [
        { title: 'Passo 1: Calçar a ponta da porta aberta', description: 'Tire o peso da folha das dobradiças antes de mexer nos parafusos.' },
        { title: 'Passo 2: Reapertar dobradiça superior (ou usar palito + cola branca)', description: 'Recupere furos espanados ou use parafuso longo ancorado no caixote.' },
        { title: 'Passo 3: Lubrificar pinos com óleo fino ou silicone (nunca óleo de cozinha)', description: 'Proteja a madeira com papel-toalha e movimente a porta 10 vezes.' },
        { title: 'Passo 4: Testar fechadura com giz e ajustar a contratesta', description: 'Lime 1–2 mm onde o trinco raspa ou use grafite em pó seco no miolo da chave.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 14913 e NBR 7178: Fechaduras de Embutir e Dobradiças', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Pado: Manuais de Instalação e Manutenção de Fechaduras', url: 'https://www.pado.com.br/', publisher: 'Pado' },
      { title: 'Stam: Guia de Ajuste de Fechaduras e Dobradiças Residenciais', url: 'https://www.stam.com.br/', publisher: 'Stam' },
    ],
  },
  {
    num: 54,
    slug: 'divisao-de-mandacaia-e-urucu-diferencas-que-mudam-o-manejo',
    file: 'docs/artigos/054-divisao-de-mandacaia-e-urucu.md',
    publishedAt: '2025-05-04T12:00:00.000Z',
    metaTitle: 'Divisão de mandaçaia e uruçu | PratiGuide',
    metaDescription: 'Entenda por que mandaçaia e uruçu não precisam de realeira, como dividir por módulo INPA sem estourar potes e os cuidados pós-divisão.',
    targetQuestion: 'Quais são as diferenças da divisão de mandaçaia e uruçu em relação à jataí?',
    terms: ['mandaçaia', 'uruçu', 'colônia', 'caixa racional', 'abelha sem ferrão', 'meliponário', 'meliponicultura', 'jataí'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa Semiárido e Amazônia Oriental: Multiplicação de Melipona', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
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
