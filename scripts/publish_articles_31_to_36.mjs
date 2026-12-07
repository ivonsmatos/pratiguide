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
    num: 31,
    slug: 'docker-para-iniciantes-seu-primeiro-container-em-30-minutos',
    file: 'docs/artigos/031-docker-para-iniciantes.md',
    publishedAt: '2025-03-12T12:00:00.000Z',
    metaTitle: 'Docker para iniciantes em 30 minutos | PratiGuide',
    metaDescription: 'Instale Docker Engine e Docker Compose no Linux, suba seu primeiro serviço com volume persistente e domine os 5 comandos essenciais.',
    targetQuestion: 'Como instalar Docker e subir o primeiro contêiner no homelab em 30 minutos?',
    terms: ['Docker', 'homelab', 'self-hosting', 'NAS', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 passos para subir seu primeiro serviço com Docker Compose',
      items: [
        { title: 'Passo 1: Instalar Docker Engine pelo repositório oficial', description: 'Evite pacotes antigos ou Snap; adicione seu usuário ao grupo docker.' },
        { title: 'Passo 2: Criar a pasta organizada /srv/docker/uptime-kuma', description: 'Centralize arquivos compose.yaml e dados em uma raiz fácil de fazer backup.' },
        { title: 'Passo 3: Escrever o compose.yaml com volume e restart', description: 'Fixe versão da imagem, mapeie porta e pasta ./data persistente.' },
        { title: 'Passo 4: Subir com docker compose up -d e testar', description: 'Abra o serviço pela rede local e valide com docker compose ps.' },
        { title: 'Passo 5: Dominar logs, pull e backup de volumes', description: 'Atualize com segurança sem perder configurações salvas na pasta ./data.' },
      ],
    },
    sources: [
      { title: 'Docker Docs: Install Docker Engine on Linux', url: 'https://docs.docker.com/engine/install/', publisher: 'Docker' },
      { title: 'Docker Docs: Compose Overview & Specification', url: 'https://docs.docker.com/compose/', publisher: 'Docker' },
      { title: 'OWASP: Docker Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html', publisher: 'OWASP' },
    ],
  },
  {
    num: 32,
    slug: 'interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade',
    file: 'docs/artigos/032-interruptores-ou-lampadas-smart.md',
    publishedAt: '2025-03-14T12:00:00.000Z',
    metaTitle: 'Interruptores ou lâmpadas smart? | PratiGuide',
    metaDescription: 'Compare interruptores smart, micromódulos e lâmpadas inteligentes em custo, fio neutro, modo desacoplado e praticidade para toda a família.',
    targetQuestion: 'Vale mais a pena instalar interruptores inteligentes ou lâmpadas smart em casa?',
    terms: ['automação local', 'Zigbee', 'Home Assistant', 'sem nuvem', 'Matter', 'Thread', 'MQTT', 'sensor'],
    sources: [
      { title: 'Zigbee2MQTT: Supported Switches, Relays & Detached Mode', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant: Local Lighting Architecture', url: 'https://www.home-assistant.io/integrations/zha/', publisher: 'Home Assistant' },
      { title: 'ABNT NBR 5410: Segurança em Instalações Elétricas Residenciais', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 33,
    slug: 'backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o',
    file: 'docs/artigos/033-backup-do-celular.md',
    publishedAt: '2025-03-16T12:00:00.000Z',
    metaTitle: 'Backup do celular: fotos, WhatsApp e 2FA | PratiGuide',
    metaDescription: 'Proteja os 5 blocos essenciais do Android ou iPhone (fotos, WhatsApp criptografado, contatos, downloads e 2FA) antes de perder o aparelho.',
    targetQuestion: 'Como fazer backup completo de fotos, WhatsApp, contatos e 2FA no celular?',
    terms: ['backup', 'autenticação em duas etapas (2FA)', 'gerenciador de senhas', 'privacidade', 'passkeys', 'phishing', 'golpe do Pix', 'VPN'],
    sources: [
      { title: 'Suporte Apple: Como fazer backup do iPhone, iPad e iPod touch', url: 'https://support.apple.com/pt-br/108771', publisher: 'Apple' },
      { title: 'Ajuda do Google: Fazer backup ou restaurar dados no Android', url: 'https://support.google.com/android/answer/2819582?hl=pt-BR', publisher: 'Google' },
      { title: 'Central de Ajuda do WhatsApp: Backup criptografado de ponta a ponta', url: 'https://faq.whatsapp.com/', publisher: 'WhatsApp' },
    ],
  },
  {
    num: 34,
    slug: 'imigracao-italiana-no-brasil-navio-hospedaria-e-registro-de',
    file: 'docs/artigos/034-imigracao-italiana-no-brasil.md',
    publishedAt: '2025-03-19T12:00:00.000Z',
    metaTitle: 'Imigração italiana: navio e hospedaria | PratiGuide',
    metaDescription: 'Encontre o navio, o livro da Hospedaria de Imigrantes, o Registro de Estrangeiro e o comune italiano usando acervos oficiais gratuitos.',
    targetQuestion: 'Como descobrir o navio e o comune de origem de um imigrante italiano no Brasil?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro gratuito em 5 passos para achar o comune italiano',
      items: [
        { title: 'Passo 1: Reunir certidões civis e casamento religioso no Brasil', description: 'Busque pistas de diocese/freguesia e defina a janela de anos de chegada.' },
        { title: 'Passo 2: Pesquisar no Acervo Digital do Museu da Imigração (SP)', description: 'Teste grafias alternativas para achar livro da Hospedaria, navio e destino.' },
        { title: 'Passo 3: Conferir listas de bordo no SIAN (Arquivo Nacional)', description: 'Verifique a grafia italiana original do embarque em Gênova ou Nápoles.' },
        { title: 'Passo 4: Buscar a Carteira Modelo 19 / Registro de Estrangeiro', description: 'Se viveu após 1938, a ficha traz foto, pais, comune e província exata.' },
        { title: 'Passo 5: Abrir livros italianos gratuitos no Portale Antenati', description: 'Com o comune confirmado, consulte nascimento e casamento direto na fonte.' },
      ],
    },
    sources: [
      { title: 'Museu da Imigração de SP: Acervo Digital (Hospedaria de Imigrantes)', url: 'https://museudaimigracao.org.br/acervodigital', publisher: 'Museu da Imigração' },
      { title: 'Arquivo Nacional: SIAN e Entrada de Estrangeiros', url: 'https://www.gov.br/arquivonacional', publisher: 'Arquivo Nacional' },
      { title: 'Ministero della Cultura: Portale Antenati', url: 'https://antenati.cultura.gov.it/', publisher: 'Ministero della Cultura' },
    ],
  },
  {
    num: 35,
    slug: 'pintura-sem-bolha-e-sem-mancha-preparo-da-parede-que-faz-80-do',
    file: 'docs/artigos/035-pintura-sem-bolha-e-sem-mancha.md',
    publishedAt: '2025-03-21T12:00:00.000Z',
    metaTitle: 'Pintura sem bolha e sem mancha | PratiGuide',
    metaDescription: 'Acerte no preparo da parede: elimine poeira, escolha fundo preparador ou selador certo, dilua corretamente e pinte sem bolhas nem emendas.',
    targetQuestion: 'Como preparar a parede para pintar em casa sem criar bolhas nem manchas?',
    terms: ['manutenção preventiva', 'ferramentas básicas', 'segurança no reparo', 'vedação', 'disjuntor', 'quadro de luz', 'registro de água', 'sifão'],
    sources: [
      { title: 'ABNT NBR 15079: Tintas para construção civil (classificação)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Suvinil: Guias técnicos de preparação de superfícies', url: 'https://www.suvinil.com.br/', publisher: 'Suvinil' },
      { title: 'Coral: Solução de problemas e patologias de pintura', url: 'https://www.coral.com.br/', publisher: 'Coral' },
    ],
  },
  {
    num: 36,
    slug: 'transferencia-para-a-caixa-nova-passo-a-passo-sem-perder-a-rainha',
    file: 'docs/artigos/036-transferencia-para-a-caixa-nova.md',
    publishedAt: '2025-03-23T12:00:00.000Z',
    metaTitle: 'Transferência para caixa racional | PratiGuide',
    metaDescription: 'Transfira seu enxame da isca PET para a caixa racional no dia certo, preservando discos de cria, rainha e vedação contra forídeos.',
    targetQuestion: 'Como fazer a transferência de abelhas sem ferrão da isca PET para a caixa nova sem perder a rainha?',
    terms: ['caixa racional', 'abelha sem ferrão', 'colônia', 'meliponário', 'meliponicultura', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo seguro da transferência em 6 passos',
      items: [
        { title: 'Passo 1: Escolher manhã quente acima de 22 °C e preparar a mesa', description: 'Deixe caixa, acetato, fita crepe, tesoura e papel-toalha prontos antes de abrir.' },
        { title: 'Passo 2: Posicionar a caixa nova no lugar exato da isca', description: 'Cole o pito de cera original na entrada nova para guiar as campeiras.' },
        { title: 'Passo 3: Cortar a PET com calma evitando potes de mel', description: 'Use estilete só para iniciar e termine o corte com tesoura limpa.' },
        { title: 'Passo 4: Descartar potes rasgados e secar respingos', description: 'Mel vazando dentro da caixa nova atrai forídeos imediatamente.' },
        { title: 'Passo 5: Transferir o bloco de discos na mesma orientação vertical', description: 'Apoie sobre bolinhas de cera de 1 cm e confira o plástico antes de descartar.' },
        { title: 'Passo 6: Fechar com acetato, vedar com fita crepe e observar', description: 'Evite abrir ou alimentar nas primeiras 24h a 48h.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa Meio Ambiente: Controle preventivo de forídeos', url: 'https://www.embrapa.br/meio-ambiente', publisher: 'Embrapa' },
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
