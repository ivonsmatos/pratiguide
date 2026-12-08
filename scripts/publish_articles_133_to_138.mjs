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
    num: 133,
    slug: 'zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados',
    file: 'docs/artigos/133-zfs-para-iniciantes-snapshots-scrub-protecao.md',
    publishedAt: '2025-11-05T12:00:00.000Z',
    metaTitle: 'ZFS para iniciantes: snapshots e scrub | PratiGuide',
    metaDescription: 'Entenda OpenZFS no homelab e TrueNAS: como checksums, Mirror/RAIDZ, snapshots instantâneos e scrub mensal protegem seus dados contra bit rot e ransomware.',
    targetQuestion: 'Como funciona o ZFS (snapshots, scrub e checksums) e por que ele protege melhor os dados no homelab?',
    terms: ['homelab', 'NAS', 'RAID', 'backup 3-2-1', 'servidor caseiro', 'self-hosting'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Configurando ZFS com segurança no TrueNAS ou Proxmox em 5 passos',
      items: [
        { title: 'Passo 1: Dar acesso direto aos discos (nunca sobre RAID por hardware)', description: 'Permite ao ZFS enxergar erros reais e executar autorreparo (self-healing).' },
        { title: 'Passo 2: Criar pool Mirror ou RAIDZ com ashift=12 e compressão lz4', description: 'Garante alinhamento 4K correto e melhor desempenho em discos modernos.' },
        { title: 'Passo 3: Separar datasets e agendar snapshots automáticos', description: 'Permite restaurar fotos e documentos em segundos após erro humano ou ransomware.' },
        { title: 'Passo 4: Agendar Scrub mensal e alertas de status DEGRADED', description: 'Valida 100% dos checksums e corrige setores silenciosamente corrompidos.' },
        { title: 'Passo 5: Replicar snapshots via zfs send/receive para backup externo 3-2-1', description: 'Mantém cópia fora do servidor com envio incremental ultrarrápido.' },
      ],
    },
    sources: [
      { title: 'OpenZFS Official Documentation: Getting Started, Snapshots and Scrub', url: 'https://openzfs.github.io/openzfs-docs/', publisher: 'OpenZFS' },
      { title: 'TrueNAS Official Documentation: ZFS Storage Pools and Scrub Tasks', url: 'https://www.truenas.com/docs/', publisher: 'TrueNAS' },
      { title: 'Proxmox VE Administration Guide: ZFS on Linux', url: 'https://pve.proxmox.com/pve-docs/chapter-sysadmin.html#chapter_zfs', publisher: 'Proxmox' },
    ],
  },
  {
    num: 134,
    slug: 'automacoes-que-sobrevivem-a-queda-de-energia-o-que-religar-e-em-que',
    file: 'docs/artigos/134-automacoes-sobrevivem-queda-energia-ordem.md',
    publishedAt: '2025-11-07T12:00:00.000Z',
    metaTitle: 'Automações pós-queda de energia local | PratiGuide',
    metaDescription: 'Configure Power-on Behavior, nobreak no roteador e Home Assistant, BIOS Power On e filtro unavailable para evitar luzes acesas e alarmes falsos na volta da luz.',
    targetQuestion: 'Como configurar automações do Home Assistant para sobreviver a quedas de energia, definindo o que religar e em que ordem?',
    terms: ['Home Assistant', 'automação local', 'casa inteligente sem nuvem', 'Zigbee', 'Matter', 'coordenador Zigbee'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindando a casa inteligente contra quedas de energia em 5 passos',
      items: [
        { title: 'Passo 1: Ajustar power_on_behavior de cada lâmpada (Off) e tomada crítica (On)', description: 'Impede que lâmpadas de quartos acendam em 100% às 3h da manhã.' },
        { title: 'Passo 2: Colocar roteador, ONU e mini PC do Home Assistant em nobreak (UPS)', description: 'Absorve piscadas curtas e garante shutdown limpo via NUT em quedas longas.' },
        { title: 'Passo 3: Filtrar unavailable e unknown nos gatilhos das automações', description: 'Elimina alarmes falsos e notificações erradas quando sensores reconectam.' },
        { title: 'Passo 4: Criar rotina de reconciliação 3 minutos após o retorno da energia', description: 'Corrige dispositivos antigos que insistiram em religar de madrugada.' },
        { title: 'Passo 5: Simular queda controlada em um sábado de manhã para validar tudo', description: 'Garante previsibilidade real antes de viajar.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Automation State Triggers (not_from)', url: 'https://www.home-assistant.io/docs/automation/trigger/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Official Documentation: Device Power-on Behavior', url: 'https://www.zigbee2mqtt.io/', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant Official Documentation: Network UPS Tools (NUT)', url: 'https://www.home-assistant.io/integrations/nut/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 135,
    slug: 'trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada',
    file: 'docs/artigos/135-trabalho-remoto-seguro-casa-vpn-wifi-tela.md',
    publishedAt: '2025-11-09T12:00:00.000Z',
    metaTitle: 'Trabalho remoto seguro em casa: VPN | PratiGuide',
    metaDescription: 'Proteja seu home office com 5 hábitos práticos: separe PC pessoal e corporativo, isole no Guest Wi-Fi, use VPN da empresa, criptografia de disco e Win+L.',
    targetQuestion: 'Como tornar o trabalho remoto (home office) seguro em casa com VPN corporativa, Wi-Fi isolado e bloqueio de tela?',
    terms: ['VPN', 'privacidade', 'autenticação em duas etapas (2FA)', 'gerenciador de senhas', 'phishing', 'backup'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Checklist de segurança do home office em 5 passos',
      items: [
        { title: 'Passo 1: Ativar bloqueio automático (3 min) e usar Win+L / Ctrl+Cmd+Q ao levantar', description: 'Protege sessões corporativas abertas de olhares ou toques acidentais.' },
        { title: 'Passo 2: Isolar o notebook da empresa no Guest Wi-Fi seguro de casa', description: 'Evita cruzamento com aparelhos IoT domésticos e protege ambos os lados.' },
        { title: 'Passo 3: Usar VPN corporativa em redes externas e manter BitLocker/FileVault ativo', description: 'Protege tráfego em viagens e dados no SSD em caso de roubo.' },
        { title: 'Passo 4: Manter 2FA, gerenciador de senhas e atualizações sem adiar', description: 'Recuse imediatamente alertas inesperados de MFA e comunique à TI.' },
        { title: 'Passo 5: Compartilhar apenas a janela do app em reuniões com Não Perturbe ligado', description: 'Evita vazamento acidental de notificações pessoais em gravações.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Fascículo de Segurança para Trabalho Remoto', url: 'https://cartilha.cert.br/fasciculos/trabalho-remoto/fasciculo-trabalho-remoto.pdf', publisher: 'CERT.br / NIC.br' },
      { title: 'NIST SP 800-46 Rev. 2: Enterprise Telework and Remote Access Security', url: 'https://csrc.nist.gov/publications/detail/sp/800-46/rev-2/final', publisher: 'NIST' },
      { title: 'LGPD (Lei nº 13.709/2018): Proteção de Dados Pessoais', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm', publisher: 'Planalto / Brasil' },
    ],
  },
  {
    num: 136,
    slug: 'como-citar-fontes-na-genealogia-para-outra-pessoa-conseguir-conferir',
    file: 'docs/artigos/136-como-citar-fontes-genealogia-conferir.md',
    publishedAt: '2025-11-12T12:00:00.000Z',
    metaTitle: 'Como citar fontes na genealogia | PratiGuide',
    metaDescription: 'Use a fórmula dos 5 blocos com 6 modelos prontos (cartório, paróquia, FamilySearch DGS, jornal e entrevista) para citar fontes genealógicas conferíveis.',
    targetQuestion: 'Como citar fontes na genealogia de forma simples e completa para que qualquer pessoa consiga encontrar e conferir o mesmo documento?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'homônimo'],
    sources: [
      { title: 'FamilySearch Research Wiki: Cite Your Sources and Genealogical Proof', url: 'https://www.familysearch.org/en/wiki/Cite_your_sources', publisher: 'FamilySearch' },
      { title: 'Board for Certification of Genealogists (BCG): Genealogy Standards', url: 'https://bcgcertification.org/', publisher: 'BCG' },
      { title: 'Evidence Explained: QuickCheck Models for Historical Citations', url: 'https://www.evidenceexplained.com/', publisher: 'Evidence Explained' },
    ],
  },
  {
    num: 137,
    slug: 'fechadura-emperrando-e-chave-dura-lubrificacao-certa-e-troca-de',
    file: 'docs/artigos/137-fechadura-emperrando-chave-dura-lubrificacao-cilindro.md',
    publishedAt: '2025-11-14T12:00:00.000Z',
    metaTitle: 'Fechadura emperrando e troca de miolo | PratiGuide',
    metaDescription: 'Destrave fechadura emperrando usando grafite seco ou PTFE (nunca óleo de cozinha!), teste alinhamento da porta e troque o cilindro (miolo) em 10 minutos.',
    targetQuestion: 'Qual é a lubrificação certa para fechadura emperrando ou chave dura e como trocar o cilindro (miolo) em casa?',
    terms: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como trocar o cilindro (miolo) da fechadura em 4 passos',
      items: [
        { title: 'Passo 1: Testar com a porta aberta e conferir o formato/tamanho do cilindro', description: 'Confirme se o problema é o miolo (e não o batente) e identifique a marca e o comprimento.' },
        { title: 'Passo 2: Soltar o parafuso central comprido na lateral da fechadura', description: 'Use chave Phillips PH2 mantendo a porta aberta.' },
        { title: 'Passo 3: Girar a chave ~15° para alinhar o came interno e puxar o miolo', description: 'Assim que o came alinha ao corpo, o cilindro desliza macio para fora.' },
        { title: 'Passo 4: Encaixar o cilindro novo, apertar o parafuso e testar antes de fechar', description: 'Valide ambos os lados várias vezes com a porta aberta antes de trancar.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 14913: Fechadura de Embutir (Requisitos e Ensaios)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Manuais Técnicos de Manutenção de Cilindros e Fechaduras', url: 'https://www.pado.com.br/', publisher: 'Pado / Fabricantes' },
    ],
  },
  {
    num: 138,
    slug: 'troca-de-caixa-velha-ou-danificada-sem-estressar-a-colonia',
    file: 'docs/artigos/138-troca-caixa-velha-danificada-abelhas-sem-ferrao.md',
    publishedAt: '2025-11-16T12:00:00.000Z',
    metaTitle: 'Troca de caixa velha de abelha nativa | PratiGuide',
    metaDescription: 'Troque uma caixa velha, úmida ou atacada por cupim por uma caixa racional nova em dia quente preservando a rainha, evitando forídeos e mantendo o mesmo ponto.',
    targetQuestion: 'Como trocar uma caixa velha ou danificada de abelhas sem ferrão por uma nova sem perder a rainha nem estressar a colônia?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'caixa racional', 'colônia', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Troca limpa da caixa velha para caixa nova em 5 passos',
      items: [
        { title: 'Passo 1: Fazer apenas em dia quente (> 22 °C) com caixa nova seca já pronta', description: 'Deixe espátula, cerume, fita crepe e acetato prontos antes de abrir.' },
        { title: 'Passo 2: Soltar potes colados nas paredes internas antes de erguer o ninho', description: 'Evita romper potes de mel e pólen durante a retirada.' },
        { title: 'Passo 3: Transferir o ninho na mesma posição vertical e conferir a rainha', description: 'Apoie sobre bolinhas de cerume e cheque todos os cantos da caixa velha.' },
        { title: 'Passo 4: Mover apenas potes intactos e limpar qualquer vazamento de pólen/mel', description: 'Previne atração imediata de moscas forídeas.' },
        { title: 'Passo 5: Colar pito de cera na entrada nova, vedar com fita crepe e devolver ao mesmo local', description: 'Mantém 100% das campeiras entrando sem desorientação.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Boas Práticas de Manejo Sanitário em Meliponários', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'Nogueira-Neto, Paulo: Vida e Criação de Abelhas Indígenas sem Ferrão', url: 'https://www.webbee.org.br/', publisher: 'Webbee / USP' },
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
