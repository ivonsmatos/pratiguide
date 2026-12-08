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
    num: 61,
    slug: 'nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario',
    file: 'docs/artigos/061-nextcloud-em-casa.md',
    publishedAt: '2025-05-21T12:00:00.000Z',
    metaTitle: 'Nextcloud em casa: nuvem própria | PratiGuide',
    metaDescription: 'Monte sua nuvem doméstica com Nextcloud AIO para arquivos, fotos, calendário e contatos sem mensalidade, com sincronização seletiva e backup 3-2-1.',
    targetQuestion: 'Vale a pena instalar Nextcloud em casa para substituir Google Drive, calendário e contatos?',
    terms: ['homelab', 'self-hosting', 'NAS', 'Docker', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Checklist em 5 passos para colocar o Nextcloud em produção em casa',
      items: [
        { title: 'Passo 1: Preparar SSD para sistema/banco e discos dedicados para arquivos', description: 'Use servidor cabeado com pelo menos 8 GB de RAM para PostgreSQL e Redis fluírem bem.' },
        { title: 'Passo 2: Instalar via Nextcloud All-in-One (AIO) com Docker', description: 'Deixe o AIO gerenciar banco de dados, cache em memória, cron e atualizações de forma integrada.' },
        { title: 'Passo 3: Criar contas individuais com 2FA e pasta compartilhada Familia', description: 'Evite login único compartilhado e defina acesso remoto via VPN ou proxy reverso HTTPS.' },
        { title: 'Passo 4: Conectar computadores (Arquivos Virtuais) e celulares (CalDAV/CardDAV)', description: 'Ative sincronização sob demanda nos notebooks e use DAVx5 no Android ou nativo no iOS.' },
        { title: 'Passo 5: Configurar backup 3-2-1 e testar restauração', description: 'Mantenha cópia local diária e backup criptografado fora de casa antes de migrar arquivos críticos.' },
      ],
    },
    sources: [
      { title: 'Nextcloud Official Documentation: All-in-One (AIO) and Administration Manual', url: 'https://docs.nextcloud.com/', publisher: 'Nextcloud' },
      { title: 'Nextcloud All-in-One Official GitHub Repository', url: 'https://github.com/nextcloud/all-in-one', publisher: 'Nextcloud' },
      { title: 'DAVx5 Official Documentation: CalDAV and CardDAV Sync for Android', url: 'https://www.davx5.com/manual/', publisher: 'DAVx5' },
    ],
  },
  {
    num: 62,
    slug: 'ar-condicionado-antigo-no-home-assistant-com-infravermelho-local',
    file: 'docs/artigos/062-ar-condicionado-antigo-infravermelho-local.md',
    publishedAt: '2025-05-23T12:00:00.000Z',
    metaTitle: 'Ar-condicionado antigo com IR local | PratiGuide',
    metaDescription: 'Automatize ar-condicionado antigo no Home Assistant sem nuvem usando emissor infravermelho local, SmartIR ou ESPHome e sensor de estado na aleta.',
    targetQuestion: 'Como controlar um ar-condicionado antigo no Home Assistant com infravermelho local sem nuvem?',
    terms: ['Home Assistant', 'automação local', 'sem nuvem', 'Zigbee', 'sensor', 'MQTT', 'Matter', 'Thread'],
    sources: [
      { title: 'Home Assistant Official Documentation: Broadlink Local Integration', url: 'https://www.home-assistant.io/integrations/broadlink/', publisher: 'Home Assistant' },
      { title: 'SmartIR Community Integration for Home Assistant', url: 'https://github.com/smartHomeHub/SmartIR', publisher: 'SmartIR' },
      { title: 'ESPHome Official Documentation: Infrared Climate Components', url: 'https://esphome.io/components/climate/climate_ir.html', publisher: 'ESPHome' },
      { title: 'Zigbee2MQTT Supported Infrared Blasters Database', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 63,
    slug: 'antivirus-no-windows-mac-android-e-iphone-o-que-ainda-e-necessario',
    file: 'docs/artigos/063-antivirus-windows-mac-android-iphone.md',
    publishedAt: '2025-05-25T12:00:00.000Z',
    metaTitle: 'Antivírus: o que ainda é necessário | PratiGuide',
    metaDescription: 'Entenda o que o Microsoft Defender, XProtect, Play Protect e iOS já protegem hoje e quais camadas reais defendem Windows, Mac, Android e iPhone.',
    targetQuestion: 'Ainda é necessário pagar antivírus no Windows, Mac, Android e iPhone hoje em dia?',
    terms: ['privacidade', 'phishing', 'backup', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'VPN', 'golpe do Pix'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 camadas de proteção prática para todos os aparelhos',
      items: [
        { title: 'Passo 1: Conferir e ativar a proteção nativa do sistema', description: 'Microsoft Defender + SmartScreen no Windows, XProtect/Gatekeeper no Mac e Play Protect no Android.' },
        { title: 'Passo 2: Remover antivírus expirados e apps "limpadores" desnecessários', description: 'Evite conflitos e alertas falsos mantendo apenas uma camada ativa confiável.' },
        { title: 'Passo 3: Bloquear instalação de apps fora da loja oficial', description: 'Desative "Instalar apps desconhecidos" no Android e jamais execute comandos estranhos no Mac.' },
        { title: 'Passo 4: Ativar atualizações automáticas, senhas únicas e 2FA', description: 'Feche brechas conhecidas e impeça invasão de contas mesmo em caso de vazamento.' },
        { title: 'Passo 5: Manter backup desconectado para arquivos insubstituíveis', description: 'Única defesa definitiva contra perda de documentos em caso de ransomware.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'AV-TEST Independent IT-Security Institute: Windows and Android Protection Tests', url: 'https://www.av-test.org/en/antivirus/', publisher: 'AV-TEST' },
      { title: 'Apple Platform Security Guide: App Security and XProtect', url: 'https://support.apple.com/guide/security/welcome/web', publisher: 'Apple' },
      { title: 'Google Android Security: Google Play Protect Overview', url: 'https://developers.google.com/android/play-protect', publisher: 'Google' },
    ],
  },
  {
    num: 64,
    slug: 'registros-de-igreja-antes-do-cartorio-batismo-casamento-e-obito',
    file: 'docs/artigos/064-registros-de-igreja-antes-do-cartorio.md',
    publishedAt: '2025-05-28T12:00:00.000Z',
    metaTitle: 'Registros de igreja antes do cartório | PratiGuide',
    metaDescription: 'Aprenda a localizar batismos, casamentos e óbitos paroquiais anteriores a 1889 no Brasil usando freguesias históricas, Catálogo do FamilySearch e cúrias.',
    targetQuestion: 'Como encontrar registros paroquiais de batismo, casamento e óbito no Brasil antes do cartório civil?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro em 5 passos para localizar registros paroquiais no Brasil',
      items: [
        { title: 'Passo 1: Descobrir a freguesia histórica da época', description: 'Consulte a história administrativa no IBGE Cidades para saber de qual município o distrito se desmembrou.' },
        { title: 'Passo 2: Abrir janela de datas de 5 a 10 anos', description: 'Idades declaradas em óbitos e casamentos do século XIX costumam oscilar vários anos.' },
        { title: 'Passo 3: Navegar pelo Catálogo do FamilySearch por cidade/paróquia', description: 'Grande parte dos livros paroquiais digitalizados não aparece na busca automática por nome.' },
        { title: 'Passo 4: Ler índices manuscritos e cruzar pais, padrinhos e capela', description: 'Use padrinhos e testemunhas recorrentes para evitar confusão com homônimos.' },
        { title: 'Passo 5: Solicitar busca à cúria diocesana quando o livro não estiver online', description: 'Envie nomes, variações, janela curta de anos e paróquia provável ao arquivo histórico da diocese.' },
      ],
    },
    sources: [
      { title: 'FamilySearch Research Wiki: Registros da Igreja no Brasil', url: 'https://www.familysearch.org/pt/wiki/Registros_da_Igreja_no_Brasil', publisher: 'FamilySearch' },
      { title: 'IBGE Cidades: Histórico de Emancipação e Formação Administrativa dos Municípios', url: 'https://cidades.ibge.gov.br/', publisher: 'IBGE' },
      { title: 'Decreto nº 9.886 de 1888: Instituição do Registro Civil no Brasil', url: 'https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-9886-7-marco-1888-542309-publicacaooriginal-50546-pe.html', publisher: 'Câmara dos Deputados' },
    ],
  },
  {
    num: 65,
    slug: 'instalar-prateleira-e-tv-na-parede-bucha-certa-para-drywall-e',
    file: 'docs/artigos/065-instalar-prateleira-e-tv-na-parede.md',
    publishedAt: '2025-05-30T12:00:00.000Z',
    metaTitle: 'Bucha certa para drywall e alvenaria | PratiGuide',
    metaDescription: 'Escolha a bucha certa para tijolo furado, concreto e drywall ao instalar prateleiras e suportes de TV fixos ou articulados com segurança e nível perfeito.',
    targetQuestion: 'Qual bucha usar para instalar prateleira e suporte de TV em parede de drywall, tijolo furado ou concreto?',
    terms: ['ferramentas básicas', 'segurança no reparo', 'manutenção preventiva', 'vedação', 'disjuntor', 'quadro de luz', 'registro de água', 'sifão'],
    sources: [
      { title: 'Fischer Brasil: Guia Técnico de Fixações para Alvenaria, Concreto e Drywall', url: 'https://www.fischer.com.br/', publisher: 'Fischer' },
      { title: 'Knauf do Brasil: Manual de Fixação de Cargas em Sistemas Drywall', url: 'https://knauf.com.br/', publisher: 'Knauf' },
      { title: 'ABNT NBR 15758: Sistemas construtivos em chapas de gesso para drywall', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 66,
    slug: 'formigas-lagartixas-e-aranhas-proteja-a-caixa-sem-veneno-perto-das',
    file: 'docs/artigos/066-formigas-lagartixas-e-aranhas-meliponario.md',
    publishedAt: '2025-06-01T12:00:00.000Z',
    metaTitle: 'Proteger a caixa sem veneno | PratiGuide',
    metaDescription: 'Aprenda a proteger caixas de abelhas sem ferrão contra formigas, lagartixas e aranhas usando barreiras físicas seguras, sem veneno nem estresse ao enxame.',
    targetQuestion: 'Como proteger caixas de abelhas sem ferrão contra formigas, lagartixas e aranhas sem usar veneno?',
    terms: ['meliponário', 'abelha sem ferrão', 'caixa racional', 'colônia', 'meliponicultura', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindagem física do meliponário em 5 passos sem veneno',
      items: [
        { title: 'Passo 1: Afastar a caixa 15 a 20 cm de muros, paredes e plantas', description: 'Elimine toda ponte física por onde formigas ou lagartixas possam subir sem passar pela barreira.' },
        { title: 'Passo 2: Instalar barreira no pé do suporte (cone invertido ou prato com água e óleo)', description: 'Mantenha graxa escondida dentro do cone ou água limpa com gotas de óleo vegetal sem risco às abelhas.' },
        { title: 'Passo 3: Vedar frestas entre módulos e evitar respingos de xarope', description: 'Passe fita após manejos e limpe imediatamente qualquer gota doce derramada no suporte.' },
        { title: 'Passo 4: Usar pedestal elevado e evitar luzes noturnas próximas', description: 'Altura entre 1,0 m e 1,5 m sem frestas atrás da caixa afasta sapos e pontos de emboscada de lagartixas.' },
        { title: 'Passo 5: Fazer ronda semanal de 3 minutos para limpar teias e barreiras', description: 'Retire folhas secas das barreiras e remova teias com pincel seco sem assustar as guardas.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão e controle integrado de inimigos naturais', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Boas práticas na criação', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
