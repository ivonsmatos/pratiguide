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
    num: 121,
    slug: 'monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha',
    file: 'docs/artigos/121-monitoramento-homelab-temperatura-disco-alertas.md',
    publishedAt: '2025-10-08T12:00:00.000Z',
    metaTitle: 'Monitoramento de homelab: disco e alertas | PratiGuide',
    metaDescription: 'Monitore saúde S.M.A.R.T. de discos, temperatura e disponibilidade do homelab com Scrutiny, Uptime Kuma e Beszel recebendo alertas no Telegram antes da falha.',
    targetQuestion: 'Como monitorar temperatura, saúde S.M.A.R.T. de discos e serviços no homelab com alertas leves antes de uma falha?',
    terms: ['homelab', 'NAS', 'RAID', 'Docker', 'servidor caseiro', 'backup 3-2-1', 'self-hosting', 'rede local'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Sistema de alertas leve para o homelab em 5 passos',
      items: [
        { title: 'Passo 1: Criar canal rápido no Telegram ou ntfy', description: 'Garante que alertas críticos cheguem no celular na hora.' },
        { title: 'Passo 2: Subir Uptime Kuma com monitores HTTP e Push de backup', description: 'Avisa se um serviço cair ou se o backup diário não rodar em 26h.' },
        { title: 'Passo 3: Ativar Scrutiny ou smartd (testes S.M.A.R.T. semanal e mensal)', description: 'Detecta setores realocados e pendentes semanas antes de o HD morrer.' },
        { title: 'Passo 4: Instalar Beszel com alertas de disco > 80% e CPU > 82 °C', description: 'Impede travamentos por partição cheia ou ventoinha entupida.' },
        { title: 'Passo 5: Disparar notificação de teste em todos os monitores', description: 'Confirma na prática que o alerta chega no seu telefone.' },
      ],
    },
    sources: [
      { title: 'Backblaze: What SMART Stats Tell Us About Hard Drive Failures', url: 'https://www.backblaze.com/blog/what-smart-stats-indicate-hard-drive-failures/', publisher: 'Backblaze' },
      { title: 'Scrutiny Official Documentation (SMART Monitoring)', url: 'https://github.com/AnalogJ/scrutiny', publisher: 'Scrutiny' },
      { title: 'Uptime Kuma Official Documentation', url: 'https://github.com/louislam/uptime-kuma', publisher: 'Uptime Kuma' },
      { title: 'Beszel Official Documentation', url: 'https://beszel.dev/', publisher: 'Beszel' },
    ],
  },
  {
    num: 122,
    slug: 'controle-por-voz-local-no-home-assistant-o-que-ja-funciona-em',
    file: 'docs/artigos/122-controle-por-voz-local-home-assistant-portugues.md',
    publishedAt: '2025-10-10T12:00:00.000Z',
    metaTitle: 'Voz local em português no Home Assistant | PratiGuide',
    metaDescription: 'Configure controle por voz 100% local em português no Home Assistant (Assist) com Whisper, Piper e openWakeWord sem Alexa nem Google na nuvem.',
    targetQuestion: 'O que já funciona em português no controle por voz local (Assist) do Home Assistant e como configurar com Whisper e Piper?',
    terms: ['Home Assistant', 'automação local', 'casa inteligente sem nuvem', 'Zigbee', 'Matter', 'Thread', 'coordenador Zigbee'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Configurando o Home Assistant Assist em português local em 5 passos',
      items: [
        { title: 'Passo 1: Instalar os Add-ons oficiais Whisper, Piper e openWakeWord', description: 'Adiciona transcrição, síntese de voz e palavra de ativação localmente.' },
        { title: 'Passo 2: Travar Whisper em idioma pt (small-int8) e voz PT-BR no Piper', description: 'Use pt_BR-faber-medium ou pt_BR-cadu-medium para respostas claras e rápidas.' },
        { title: 'Passo 3: Criar o pipeline Casa Local PT em Assistentes de Voz', description: 'Conecta STT, motor de intenções Assist e TTS em um perfil padrão.' },
        { title: 'Passo 4: Expor apenas 20 a 50 entidades essenciais com apelidos naturais', description: 'Organize Áreas corretas e adicione aliases curtos em português.' },
        { title: 'Passo 5: Criar Sentence Triggers para frases personalizadas da família', description: 'Dispara rotinas como Boa Noite e Modo Cinema com quase 100% de acerto.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Assist Local Voice Control', url: 'https://www.home-assistant.io/voice_control/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Official Documentation: Voice Preview Edition', url: 'https://www.home-assistant.io/voice-pe/', publisher: 'Home Assistant' },
      { title: 'Rhasspy / Open Home Foundation: Piper Neural TTS', url: 'https://github.com/rhasspy/piper', publisher: 'Open Home Foundation' },
      { title: 'ESPHome Official Documentation: microWakeWord', url: 'https://esphome.io/components/micro_wake_word.html', publisher: 'ESPHome' },
    ],
  },
  {
    num: 123,
    slug: 'bluetooth-qr-code-e-carregador-publico-riscos-reais-e-mitos-comuns',
    file: 'docs/artigos/123-bluetooth-qr-code-carregador-publico-riscos-mitos.md',
    publishedAt: '2025-10-12T12:00:00.000Z',
    metaTitle: 'Bluetooth, QR Code e carregador público | PratiGuide',
    metaDescription: 'Separe riscos reais de mitos sobre QR Code falso (quishing), carregador USB público (juice jacking) e Bluetooth ligado, com defesas práticas.',
    targetQuestion: 'Quais são os riscos reais e os mitos comuns sobre Bluetooth ligado, QR Code falso e carregadores USB públicos?',
    terms: ['phishing', 'golpe do Pix', 'privacidade', 'autenticação em duas etapas (2FA)', 'VPN'],
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Dispositivos Móveis e Phishing)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'CISA / FCC: Consumer Advisories on Public USB Charging and QR Code Phishing', url: 'https://www.cisa.gov/', publisher: 'CISA' },
      { title: 'Banco Central do Brasil: Orientações de Segurança em Pix e QR Code', url: 'https://www.bcb.gov.br/', publisher: 'Banco Central do Brasil' },
    ],
  },
  {
    num: 124,
    slug: 'primagem-e-casamento-entre-parentes-entendendo-registros-antigos',
    file: 'docs/artigos/124-primagem-casamento-entre-parentes-genealogia.md',
    publishedAt: '2025-10-15T12:00:00.000Z',
    metaTitle: 'Primagem e casamento entre parentes | PratiGuide',
    metaDescription: 'Entenda graus de consanguinidade e afinidade em casamentos antigos da Igreja, encontre processos de dispensa matrimonial e evite duplicar ancestrais.',
    targetQuestion: 'Como interpretar registros antigos de primagem, graus de consanguinidade e processos de dispensa matrimonial na genealogia?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de casamento', 'homônimo'],
    sources: [
      { title: 'FamilySearch Research Wiki: Registros Eclesiásticos e Processos Matrimoniais no Brasil', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
      { title: 'Arquidiocese de São Paulo / Cúrias Diocesanas: Processos de Dispensa Matrimonial', url: 'https://arquisp.org.br/', publisher: 'Arquidiocese de São Paulo' },
      { title: 'ISOGG Wiki: Pedigree Collapse and Endogamy', url: 'https://isogg.org/wiki/Pedigree_collapse', publisher: 'ISOGG' },
    ],
  },
  {
    num: 125,
    slug: 'manutencao-preventiva-por-estacao-calendario-anual-da-casa-em-uma',
    file: 'docs/artigos/125-manutencao-preventiva-por-estacao-calendario-anual.md',
    publishedAt: '2025-10-17T12:00:00.000Z',
    metaTitle: 'Calendário anual de manutenção da casa | PratiGuide',
    metaDescription: 'Checklist anual da casa por estação em uma página: calhas, caixa d água, DR/DPS, silicone no inverno, mangueira de gás e prevenção de infiltrações.',
    targetQuestion: 'Como montar um calendário anual de manutenção preventiva da casa por estação para evitar consertos caros?',
    terms: ['manutenção preventiva', 'ferramentas básicas', 'quadro de luz', 'disjuntor', 'vedação', 'sifão', 'segurança no reparo'],
    sources: [
      { title: 'ABNT NBR 5674: Manutenção de Edificações', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 8473 / NBR 8613: Regulador e Mangueira para Gás GLP', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Guia de Manutenção Preventiva Elétrica Residencial', url: 'https://abracopel.org/', publisher: 'Abracopel' },
    ],
  },
  {
    num: 126,
    slug: 'revisao-interna-da-colonia-com-que-frequencia-abrir-e-o-que-observar',
    file: 'docs/artigos/126-revisao-interna-colonia-frequencia-observar.md',
    publishedAt: '2025-10-19T12:00:00.000Z',
    metaTitle: 'Revisão interna da colônia de abelhas | PratiGuide',
    metaDescription: 'Descubra de quanto em quanto tempo abrir a caixa de abelhas sem ferrão, o que checar em 60 segundos sem perder calor nem atrair forídeos e como vedar.',
    targetQuestion: 'Com que frequência abrir a caixa de abelhas sem ferrão para revisão interna e o que observar sem estressar a colônia?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Checklist de revisão interna em 60 segundos',
      items: [
        { title: 'Passo 1: Conferir clima (dia quente > 22 °C, sem vento) e ter fita crepe à mão', description: 'Evite choque térmico nas crias e já prepare a vedação imediata.' },
        { title: 'Passo 2: Checar postura nova nos discos sem rasgar o invólucro', description: 'Células novas confirmam rainha ativa sem precisar caçá-la.' },
        { title: 'Passo 3: Avaliar reservas de mel e pólen e o volume ocupado', description: 'Retire melgueira vazia em colônias fracas antes do frio.' },
        { title: 'Passo 4: Inspecionar cantos buscando forídeos, umidade ou mofo', description: 'Aja rápido se houver pólen rompido ou excesso de umidade.' },
        { title: 'Passo 5: Fechar sem esmagar abelhas e passar fita crepe nas frestas', description: 'Restaura o lacre contra luz e forídeos enquanto as abelhas propolizam.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Boas Práticas de Manejo em Meliponários', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'Embrapa: Controle Preventivo de Forídeos e Manejo Racional', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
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
