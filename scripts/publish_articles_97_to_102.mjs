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
    num: 97,
    slug: 'nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca',
    file: 'docs/artigos/097-nobreak-ups-para-homelab.md',
    publishedAt: '2025-08-13T12:00:00.000Z',
    metaTitle: 'Nobreak (UPS) para homelab: guia real | PratiGuide',
    metaDescription: 'Dimensione o nobreak (UPS) certo em Watts reais e onda senoidal para homelab e NAS, configure desligamento automático com NUT via USB e teste a bateria.',
    targetQuestion: 'Como dimensionar um nobreak (UPS) para homelab e configurar o desligamento automático seguro com NUT?',
    terms: ['homelab', 'NAS', 'servidor caseiro', 'RAID', 'backup 3-2-1', 'Docker', 'self-hosting', 'rede local'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Dimensionamento e desligamento automático com nobreak em 5 passos',
      items: [
        { title: 'Passo 1: Somar o consumo real em Watts (W) de pico do servidor, NAS e rede', description: 'Olhe sempre os Watts reais entregues pelo nobreak, nunca apenas a potência em VA.' },
        { title: 'Passo 2: Adicionar 40% de folga e escolher onda senoidal pura para fonte ATX PFC', description: 'Exija porta USB compatível com NUT e jamais ligue impressora a laser no nobreak.' },
        { title: 'Passo 3: Conectar o USB e configurar o NUT em modo servidor + clientes de rede', description: 'Dispare o desligamento limpo com 5 minutos fora da luz ou bateria em 35% a 40%.' },
        { title: 'Passo 4: Ativar Restore on AC Power Loss na BIOS e alertas no Home Assistant', description: 'Garante retorno automático após a volta da luz e aviso imediato no celular.' },
        { title: 'Passo 5: Fazer teste real de queda a cada 6 meses e trocar bateria a cada 2-4 anos', description: 'Evita descobrir durante um temporal que a bateria estacionária já perdeu carga.' },
      ],
    },
    sources: [
      { title: 'Network UPS Tools (NUT): Official Documentation and Compatibility List', url: 'https://networkupstools.org/', publisher: 'NUT' },
      { title: 'Home Assistant Official Documentation: Network UPS Tools (NUT) Integration', url: 'https://www.home-assistant.io/integrations/nut/', publisher: 'Home Assistant' },
      { title: 'TrueNAS Documentation: Configuring UPS Service and Automated Shutdown', url: 'https://www.truenas.com/docs/', publisher: 'TrueNAS' },
    ],
  },
  {
    num: 98,
    slug: 'cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa',
    file: 'docs/artigos/098-cameras-locais-gravacao-em-nas.md',
    publishedAt: '2025-08-15T12:00:00.000Z',
    metaTitle: 'Câmeras locais gravando no NAS | PratiGuide',
    metaDescription: 'Monte câmeras IP PoE ou Wi-Fi com ONVIF/RTSP gravando direto no seu NAS via Frigate NVR, bloqueadas da internet e com acesso remoto seguro por VPN.',
    targetQuestion: 'Como configurar câmeras de segurança locais gravando no NAS sem nuvem e sem mensalidade?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'NAS', 'rede local', 'sensor', 'MQTT', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Sistema de câmeras locais no NAS em 5 passos com privacidade real',
      items: [
        { title: 'Passo 1: Escolher câmeras com ONVIF/RTSP, fluxo duplo e preferência por PoE', description: 'Main stream para gravação limpa e sub stream leve para detecção local de pessoas.' },
        { title: 'Passo 2: Separar HDD CMR/vigilância dedicado no NAS (nunca SSD principal 24/7)', description: 'Protege a vida útil do SSD do sistema e entrega espaço barato para 7 a 30 dias.' },
        { title: 'Passo 3: Desativar P2P/nuvem e bloquear internet das câmeras no roteador/VLAN', description: 'Configure NTP local para o relógio das gravações nunca sair de hora.' },
        { title: 'Passo 4: Subir Frigate NVR com zonas, máscaras de privacidade e OpenVINO', description: 'Elimina alertas falsos de árvores/rua e respeita janelas e quintais vizinhos.' },
        { title: 'Passo 5: Acessar via VPN privada e automatizar corte físico de câmeras internas', description: 'Desliga câmeras internas automaticamente quando qualquer morador está em casa.' },
      ],
    },
    sources: [
      { title: 'Frigate NVR Official Documentation: Recommended Hardware, Storage and Setup', url: 'https://docs.frigate.video/', publisher: 'Frigate NVR' },
      { title: 'Home Assistant Official Documentation: Frigate Integration and Cameras', url: 'https://www.home-assistant.io/integrations/camera/', publisher: 'Home Assistant' },
      { title: 'OWASP Internet of Things Security Guidelines: Network Segmentation', url: 'https://owasp.org/www-project-internet-of-things/', publisher: 'OWASP' },
    ],
  },
  {
    num: 99,
    slug: 'criancas-online-controles-parentais-que-respeitam-e-funcionam',
    file: 'docs/artigos/099-criancas-online-controles-parentais.md',
    publishedAt: '2025-08-17T12:00:00.000Z',
    metaTitle: 'Crianças online: controles parentais | PratiGuide',
    metaDescription: 'Proteja crianças na internet sem espionagem invasiva: Google Family Link, Tempo de Uso da Apple, DNS familiar no roteador e combinados por idade.',
    targetQuestion: 'Quais controles parentais gratuitos realmente funcionam para proteger crianças online sem quebrar a confiança?',
    terms: ['privacidade', 'phishing', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'backup', 'VPN', 'golpe do Pix'],
    sources: [
      { title: 'SaferNet Brasil e NIC.br / CERT.br: Guia de Segurança Digital para Pais e Filhos', url: 'https://new.safernet.org.br/', publisher: 'SaferNet Brasil' },
      { title: 'Sociedade Brasileira de Pediatria (SBP): Manual de Orientação #MenosTelas', url: 'https://www.sbp.com.br/', publisher: 'SBP' },
      { title: 'Google Family Link and Apple Screen Time Official Parental Control Docs', url: 'https://families.google/familylink/', publisher: 'Google / Apple' },
    ],
  },
  {
    num: 100,
    slug: 'registros-militares-alistamento-reservista-e-arquivos-do-exercito',
    file: 'docs/artigos/100-registros-militares-genealogia.md',
    publishedAt: '2025-08-20T12:00:00.000Z',
    metaTitle: 'Registros militares na genealogia | PratiGuide',
    metaDescription: 'Pesquise certificados de reservista, listas de alistamento na Hemeroteca, bancos da FEB, AHEx e pedidos gratuitos via Fala.BR (LAI) na genealogia.',
    targetQuestion: 'Onde e como pesquisar registros militares brasileiros (alistamento, reservista, FEB e AHEx) para genealogia?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro em 5 passos para encontrar registros militares na genealogia',
      items: [
        { title: 'Passo 1: Buscar Certificado de Reservista ou CDI em casa e anotar RA e unidade', description: 'Número de RA, quartel, Tiro de Guerra e Região Militar aceleram buscas oficiais.' },
        { title: 'Passo 2: Pesquisar listas de sorteio e alistamento na Hemeroteca Digital', description: 'Filtre pela década em que o ancestral completou 18 a 21 anos nos jornais da época.' },
        { title: 'Passo 3: Consultar índices do AHEx, bases da FEB, SIAN (Arquivo Nacional) e PMs', description: 'Cruze século XIX (Guarda Nacional/Paraguai), Segunda Guerra e carreira militar.' },
        { title: 'Passo 4: Abrir pedido gratuito via Fala.BR (LAI) para ancestrais falecidos', description: 'Informe nome completo, filiação, cidade, época provável e anexe certidão de óbito.' },
        { title: 'Passo 5: Investigar processos de pensão militar e registros de leva na Europa', description: 'Processos de pensão de viúvas frequentemente guardam dossiês inteiros de certidões.' },
      ],
    },
    sources: [
      { title: 'Arquivo Histórico do Exército (AHEx): Acervo Documental e Banco da FEB', url: 'https://ahex.eb.mil.br/', publisher: 'AHEx / Exército Brasileiro' },
      { title: 'Arquivo Nacional: Sistema SIAN (Fundo Ministério da Guerra)', url: 'https://sian.an.gov.br/', publisher: 'Arquivo Nacional' },
      { title: 'Plataforma Fala.BR (CGU): Pedidos de Acesso à Informação (LAI)', url: 'https://falabr.cgu.gov.br/', publisher: 'CGU / Gov.br' },
      { title: 'Biblioteca Nacional: Hemeroteca Digital Brasileira', url: 'https://bndigital.bn.gov.br/hemeroteca-digital/', publisher: 'Biblioteca Nacional' },
    ],
  },
  {
    num: 101,
    slug: 'piso-estufado-taco-solto-e-ceramica-oca-causas-e-reparos-possiveis',
    file: 'docs/artigos/101-piso-estufado-taco-solto-ceramica-oca.md',
    publishedAt: '2025-08-22T12:00:00.000Z',
    metaTitle: 'Piso estufado, taco solto e oco | PratiGuide',
    metaDescription: 'Entenda por que cerâmica e porcelanato estufam, faça o teste do som, reassente peças soltas com argamassa AC-III e dupla colagem e cole tacos com adesivo PU.',
    targetQuestion: 'Por que o piso estufa ou fica oco e como reparar cerâmica, porcelanato e taco solto corretamente?',
    terms: ['manutenção preventiva', 'ferramentas básicas', 'segurança no reparo', 'vedação', 'registro de água', 'sifão', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Reparo pontual seguro de piso cerâmico ou porcelanato solto em 5 passos',
      items: [
        { title: 'Passo 1: Mapear todas as peças ocas com teste de percussão e fita crepe', description: 'Verifique se há umidade no contrapiso ou garantia da construtora (< 5 anos) antes de quebrar.' },
        { title: 'Passo 2: Raspar todo o rejunte ao redor das peças soltas com óculos e luvas', description: 'Evita lascar as bordas das peças boas vizinhas ao levantar a peça descolada.' },
        { title: 'Passo 3: Remover argamassa velha, aspirar o pó e checar folga de 5-10 mm sob o rodapé', description: 'Sem junta de dilatação perimetral, o piso volta a estufar no próximo choque térmico.' },
        { title: 'Passo 4: Assentar com argamassa correta (AC-III para porcelanato) em dupla colagem', description: 'Nivele com martelo de borracha branco e espaçadores plásticos.' },
        { title: 'Passo 5: Aguardar 24-72h de cura antes de rejuntar e proteger por 3 a 7 dias', description: 'Para tacos de madeira soltos, use adesivo PU para madeira com peso por 24h.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 13753 e NBR 14081: Revestimento Cerâmico e Argamassa Colante', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Quartzolit / Weber: Manuais Técnicos de Assentamento e Dupla Colagem', url: 'https://www.quartzolit.weber/', publisher: 'Quartzolit' },
      { title: 'IBAPE: Patologias em Revestimentos Cerâmicos e Descolamento de Pisos', url: 'https://ibape-nacional.com.br/', publisher: 'IBAPE' },
    ],
  },
  {
    num: 102,
    slug: 'legislacao-e-cadastro-de-meliponario-o-que-a-lei-pede-no-seu-estado',
    file: 'docs/artigos/102-legislacao-e-cadastro-de-meliponario.md',
    publishedAt: '2025-08-24T12:00:00.000Z',
    metaTitle: 'Legislação e cadastro de meliponário | PratiGuide',
    metaDescription: 'Entenda a Resolução CONAMA 496/2020 (regra das 49 colônias), cadastros estaduais gratuitos, origem legal de enxames e inspeção sanitária (Selo ARTE).',
    targetQuestion: 'O que a legislação federal (CONAMA 496/2020) e os estados exigem para criar abelhas sem ferrão legalmente?',
    terms: ['meliponicultura', 'meliponário', 'abelha sem ferrão', 'colônia', 'caixa racional', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e manejo sustentáveis das abelhas sem ferrão)', url: 'https://www.in.gov.br/', publisher: 'CONAMA / DOU' },
      { title: 'Ministério da Agricultura e Pecuária (MAPA): Programa Selo ARTE', url: 'https://www.gov.br/agricultura/', publisher: 'MAPA' },
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas (Legislação)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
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
