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
    lastFactCheckedAt: '2026-12-09',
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
    num: 199,
    slug: 'homelab-para-estudar-ti-laboratorio-de-redes-e-linux-sem-pagar-nuvem',
    file: 'docs/artigos/199-homelab-estudar-ti-laboratorio-redes-linux-sem-nuvem.md',
    publishedAt: '2026-04-08T12:00:00.000Z',
    metaTitle: 'Homelab para estudar TI, Linux e redes | PratiGuide',
    metaDescription: 'Monte um laboratório de TI em casa com Proxmox VE, VMs Linux, OPNsense, Docker e Ansible sem pagar faturas de nuvem e ganhe prática real para carreira.',
    targetQuestion: 'Como montar um homelab acessível para estudar Linux, redes, Docker, automação e cibersegurança em casa sem pagar faturas de nuvem pública?',
    terms: ['homelab', 'Docker', 'self-hosting', 'backup 3-2-1'],
    sources: [
      { title: 'Proxmox VE Official Documentation: Installation, Cloud-Init Templates and Virtual Networking', url: 'https://pve.proxmox.com/pve-docs/', publisher: 'Proxmox Server Solutions' },
      { title: 'Docker Official Documentation: Engine, Compose and Networking', url: 'https://docs.docker.com/', publisher: 'Docker Inc.' },
      { title: 'Ansible Official Documentation: Getting Started with Infrastructure Automation', url: 'https://docs.ansible.com/', publisher: 'Red Hat / Ansible' },
      { title: 'Ubuntu Cloud Images: Official Minimal Server Images for Virtualization', url: 'https://cloud-images.ubuntu.com/', publisher: 'Canonical' },
    ],
  },
  {
    num: 200,
    slug: 'geladeira-maquina-de-lavar-e-fim-de-ciclo-alertas-uteis-com-tomada',
    file: 'docs/artigos/200-geladeira-maquina-lavar-fim-ciclo-alertas-tomada.md',
    publishedAt: '2026-04-10T12:00:00.000Z',
    metaTitle: 'Alertas de geladeira e lavadora com tomada | PratiGuide',
    metaDescription: 'Receba alertas de fim de ciclo da máquina de lavar e falha ou porta aberta na geladeira usando tomada medidora local no Home Assistant com segurança.',
    targetQuestion: 'Como configurar alertas locais de fim de ciclo da máquina de lavar e monitoramento preventivo da geladeira usando tomada inteligente com medição de energia?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'Home Assistant Official Documentation: Numeric State Trigger and Helpers', url: 'https://www.home-assistant.io/docs/automation/trigger/#numeric-state-trigger', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Documentation: Reporting Configuration and Power Monitoring Plugs', url: 'https://www.zigbee2mqtt.io/guide/usage/exposes.html', publisher: 'Zigbee2MQTT' },
      { title: 'ABNT NBR 14136 / INMETRO: Padrão Brasileiro de Plugues e Tomadas (10 A e 20 A)', url: 'https://www.gov.br/inmetro/pt-br', publisher: 'INMETRO / ABNT' },
      { title: 'ESPHome Official Documentation: Power Monitoring and CT Clamp Sensor', url: 'https://esphome.io/components/sensor/ct_clamp.html', publisher: 'ESPHome / Open Home Foundation' },
    ],
  },
  {
    num: 201,
    slug: 'verificacao-em-marketplaces-e-bancos-nunca-digite-o-codigo-que-chegou',
    file: 'docs/artigos/201-verificacao-marketplaces-bancos-nunca-digite-codigo.md',
    publishedAt: '2026-04-12T12:00:00.000Z',
    metaTitle: 'Golpe do código em marketplaces e bancos | PratiGuide',
    metaDescription: 'Entenda o golpe do código SMS na OLX, Mercado Livre e falsa central de banco (0800), como identificar em segundos e o que fazer nos primeiros 5 minutos.',
    targetQuestion: 'Por que você nunca deve informar ou digitar códigos SMS pedidos em ligações de bancos ou chats de marketplaces como OLX e Mercado Livre?',
    terms: ['phishing', 'privacidade', 'gerenciador de senhas'],
    sources: [
      { title: 'FEBRABAN: Campanha Antifraude e Golpe da Falsa Central Telefônica', url: 'https://antifraudes.febraban.org.br/', publisher: 'FEBRABAN' },
      { title: 'Banco Central do Brasil: Mecanismo Especial de Devolução (MED) do Pix', url: 'https://www.bcb.gov.br/estabilidadefinanceira/pix', publisher: 'Banco Central do Brasil' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Golpes e 2FA)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Mercado Livre / Central de Segurança: Como Identificar Contatos Falsos', url: 'https://www.mercadolivre.com.br/seguranca', publisher: 'Mercado Livre' },
    ],
  },
  {
    num: 202,
    slug: 'reencontro-de-familia-como-organizar-um-encontro-a-partir-da-pesquisa',
    file: 'docs/artigos/202-reencontro-familia-como-organizar-encontro-pesquisa.md',
    publishedAt: '2026-04-15T12:00:00.000Z',
    metaTitle: 'Reencontro de família a partir da pesquisa | PratiGuide',
    metaDescription: 'Organize um reencontro de família inesquecível a partir da sua árvore genealógica: painel impresso, crachás por ramo, mesa de digitalização e custos.',
    targetQuestion: 'Como organizar um reencontro de família memorável a partir da pesquisa genealógica usando painel da árvore, crachás por ramo e mesa de digitalização?',
    terms: ['árvore genealógica', 'ancestral'],
    sources: [
      { title: 'FamilySearch Blog: How to Plan a Memorable Family Reunion Centered on Family History', url: 'https://www.familysearch.org/en/blog/', publisher: 'FamilySearch' },
      { title: 'National Genealogical Society (NGS): Preserving Family Stories and Gatherings', url: 'https://www.ngsgenealogy.org/', publisher: 'NGS' },
      { title: 'Museu da Pessoa: Metodologia de Registro de Histórias de Vida e Memória Familiar', url: 'https://museudapessoa.org/', publisher: 'Museu da Pessoa / Brasil' },
      { title: 'Library of Congress: Tips for Recording Oral History Interviews with Family Members', url: 'https://www.loc.gov/folklife/familyfolklife/', publisher: 'Library of Congress' },
    ],
  },
  {
    num: 203,
    slug: 'cola-fita-e-massa-para-cada-material-guia-rapido-de-fixacao-sem-furo',
    file: 'docs/artigos/203-cola-fita-massa-cada-material-fixacao-sem-furo.md',
    publishedAt: '2026-04-17T12:00:00.000Z',
    metaTitle: 'Cola, fita e massa: fixação sem furo | PratiGuide',
    metaDescription: 'Guia rápido de fixação sem furadeira: saiba quando usar tiras Command, fita VHB, adesivo Polímero MS, epóxi, cola de madeira ou quando o furo é obrigatório.',
    targetQuestion: 'Qual cola, fita dupla face ou massa escolher para cada material e peso em casa sem usar furadeira, e em quais casos o furo com bucha é obrigatório?',
    terms: ['ferramentas básicas', 'segurança no reparo', 'manutenção preventiva'],
    sources: [
      { title: '3M Brasil: Guia Técnico de Fitas VHB e Tiras Removíveis Command', url: 'https://www.3m.com.br/', publisher: '3M do Brasil' },
      { title: 'Tekbond / Saint-Gobain: Manual Técnico de Adesivos Polímero MS, Epóxi e Selantes', url: 'https://www.tekbond.com.br/', publisher: 'Tekbond' },
      { title: 'Henkel / Loctite / Cascola: Guia de Seleção de Adesivos por Substrato', url: 'https://www.cascola.com.br/', publisher: 'Henkel Brasil' },
      { title: 'ABNT NBR 15198: Espelhos de Prata (Requisitos de Instalação e Adesivos)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 204,
    slug: 'meliponario-em-sitio-chacara-e-quintal-pequeno-adapte-o-projeto-ao',
    file: 'docs/artigos/204-meliponario-sitio-chacara-quintal-pequeno-projeto.md',
    publishedAt: '2026-04-19T12:00:00.000Z',
    metaTitle: 'Meliponário em sítio, chácara e quintal | PratiGuide',
    metaDescription: 'Adapte seu meliponário ao espaço disponível: quintal pequeno, chácara ou sítio, com espécies nativas, sombra ventilada, altura certa e pasto floral.',
    targetQuestion: 'Como adaptar o projeto de um meliponário de abelhas sem ferrão para quintal pequeno, chácara ou sítio garantindo sombra, pasto floral e convivência segura?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Instalação do Meliponário)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'A.B.E.L.H.A.: Guia de Implantação de Meliponários e Pasto Meliponícola', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'USP / Laboratório de Abelhas (IB-USP): Instalação de Caixas Racionais e Microclima', url: 'https://www.ib.usp.br/abelhas/', publisher: 'Universidade de São Paulo' },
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
