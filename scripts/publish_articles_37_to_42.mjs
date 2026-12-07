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
    num: 37,
    slug: 'proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa',
    file: 'docs/artigos/037-proxmox-ve-passo-a-passo.md',
    publishedAt: '2025-03-26T12:00:00.000Z',
    metaTitle: 'Proxmox VE passo a passo em casa | PratiGuide',
    metaDescription: 'Instale o Proxmox VE gratuito no mini PC, configure o repositório sem assinatura, crie VMs e LXCs e proteja seu homelab com snapshots.',
    targetQuestion: 'Como instalar e configurar o Proxmox VE gratuitamente no homelab em casa?',
    terms: ['homelab', 'self-hosting', 'Docker', 'NAS', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo da instalação do Proxmox VE em 4 passos',
      items: [
        { title: 'Passo 1: Ativar VT-x / AMD-V na BIOS e gravar ISO', description: 'Habilite virtualização, IOMMU e Restore on AC Power Loss antes do boot.' },
        { title: 'Passo 2: Instalar no SSD com IP fixo na rede cabeada', description: 'Escolha um IP fora do DHCP do roteador para acessar em https://IP:8006.' },
        { title: 'Passo 3: Trocar para o repositório No-Subscription', description: 'Desative pve-enterprise, ative pve-no-subscription e rode Refresh + Upgrade.' },
        { title: 'Passo 4: Criar sua primeira VM (Debian/HAOS) ou LXC', description: 'Use CPU host em VMs, LXC sem privilégios e agende backups fora do SSD.' },
      ],
    },
    sources: [
      { title: 'Proxmox VE Administration Guide (Official Documentation)', url: 'https://pve.proxmox.com/pve-docs/', publisher: 'Proxmox' },
      { title: 'Home Assistant: Alternative Installation on KVM/Proxmox', url: 'https://www.home-assistant.io/installation/alternative', publisher: 'Home Assistant' },
      { title: 'Debian Wiki: KVM Virtualization Basics', url: 'https://wiki.debian.org/KVM', publisher: 'Debian' },
    ],
  },
  {
    num: 38,
    slug: 'sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita',
    file: 'docs/artigos/038-sensor-de-presenca-ou-movimento.md',
    publishedAt: '2025-03-28T12:00:00.000Z',
    metaTitle: 'Sensor de presença ou movimento? | PratiGuide',
    metaDescription: 'Entenda quando usar PIR a pilha e quando escolher radar mmWave para que a luz automática nunca apague no banho ou no escritório.',
    targetQuestion: 'Qual a diferença entre sensor de presença mmWave e sensor de movimento PIR na automação de luz?',
    terms: ['sensor', 'automação local', 'Zigbee', 'Home Assistant', 'sem nuvem', 'Matter', 'Thread', 'MQTT'],
    sources: [
      { title: 'Zigbee2MQTT: Occupancy & mmWave Presence Sensors', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant: Blueprints & Motion-Activated Lighting', url: 'https://www.home-assistant.io/docs/automation/', publisher: 'Home Assistant' },
      { title: 'Texas Instruments: mmWave Radar Sensors Overview', url: 'https://www.ti.com/sensors/mmwave-radar/overview.html', publisher: 'Texas Instruments' },
    ],
  },
  {
    num: 39,
    slug: 'celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa',
    file: 'docs/artigos/039-celular-roubado-primeiras-2-horas.md',
    publishedAt: '2025-03-30T12:00:00.000Z',
    metaTitle: 'Celular roubado: primeiras 2 horas | PratiGuide',
    metaDescription: 'Siga a ordem exata em caso de roubo: bloqueio remoto e Celular Seguro, bancos, chip SIM, troca de e-mail/WhatsApp e BO com IMEI.',
    targetQuestion: 'O que fazer nas primeiras 2 horas após ter o celular roubado, na ordem certa?',
    terms: ['golpe do Pix', 'phishing', 'autenticação em duas etapas (2FA)', 'gerenciador de senhas', 'backup', 'privacidade', 'passkeys', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro de emergência em 5 etapas nas primeiras 2 horas',
      items: [
        { title: 'Etapa 1 (0–15 min): Bloquear aparelho remoto e bancos', description: 'Acione Celular Seguro, Modo Perdido/Apagar (Google/Apple) e bloqueio nos bancos.' },
        { title: 'Etapa 2 (15–30 min): Suspender o chip SIM na operadora', description: 'Impede que coloquem seu chip em outro aparelho para receber códigos SMS.' },
        { title: 'Etapa 3 (30–60 min): Trocar senha do e-mail e encerrar sessões', description: 'Mude a senha da Conta Google/Apple e desconecte todos os dispositivos.' },
        { title: 'Etapa 4 (45–60 min): Desativar WhatsApp temporariamente', description: 'Envie e-mail para support@whatsapp.com com +55 DDD número para barrar golpes.' },
        { title: 'Etapa 5 (60–120 min): Registrar BO com horário e IMEI', description: 'Faça na Delegacia Virtual e guarde o PDF junto aos protocolos dos bancos.' },
      ],
    },
    sources: [
      { title: 'Ministério da Justiça: Programa Celular Seguro', url: 'https://celularseguro.mj.gov.br/', publisher: 'Governo Federal' },
      { title: 'Suporte Apple: Se o iPhone ou iPad for perdido ou roubado', url: 'https://support.apple.com/pt-br/120837', publisher: 'Apple' },
      { title: 'Ajuda do Google: Encontrar, proteger ou limpar Android perdido', url: 'https://support.google.com/android/answer/6160491?hl=pt-BR', publisher: 'Google' },
    ],
  },
  {
    num: 40,
    slug: 'imigracao-portuguesa-passaportes-paroquias-e-arquivos-distritais',
    file: 'docs/artigos/040-imigracao-portuguesa-passaportes-paroquias.md',
    publishedAt: '2025-04-02T12:00:00.000Z',
    metaTitle: 'Imigração portuguesa: arquivos grátis | PratiGuide',
    metaDescription: 'Encontre passaportes, freguesia e assentos de batismo portugueses gratuitamente no Tombo.pt, Digitarq, CEPESE e Civil Online.',
    targetQuestion: 'Como pesquisar passaportes e livros paroquiais portugueses gratuitos nos Arquivos Distritais?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    sources: [
      { title: 'Tombo.pt: Índice de Livros Paroquiais e Passaportes de Portugal', url: 'https://tombo.pt/', publisher: 'Tombo.pt' },
      { title: 'DGLAB Portugal: Portal CRAV e Arquivos Distritais (Digitarq)', url: 'https://crav.arquivos.pt/', publisher: 'DGLAB / Torre do Tombo' },
      { title: 'IRN Portugal: Civil Online (Assentos após 1911)', url: 'https://www.civilonline.mj.pt/', publisher: 'IRN Portugal' },
      { title: 'CEPESE: Base de Dados da Emigração Portuguesa', url: 'https://www.cepese.pt/', publisher: 'CEPESE' },
    ],
  },
  {
    num: 41,
    slug: 'mofo-e-infiltracao-descubra-a-origem-antes-de-pintar-por-cima',
    file: 'docs/artigos/041-mofo-e-infiltracao-descubra-a-origem.md',
    publishedAt: '2025-04-04T12:00:00.000Z',
    metaTitle: 'Mofo e infiltração: ache a origem | PratiGuide',
    metaDescription: 'Identifique se a umidade vem de condensação, capilaridade, telhado ou vazamento com testes simples, limpe o mofo com segurança e elimine a causa.',
    targetQuestion: 'Como descobrir a origem do mofo e da infiltração antes de pintar a parede por cima?',
    terms: ['manutenção preventiva', 'vedação', 'registro de água', 'ferramentas básicas', 'segurança no reparo', 'sifão', 'disjuntor', 'quadro de luz'],
    sources: [
      { title: 'ABNT NBR 9575: Impermeabilização (Seleção e Projeto)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'EPA: A Brief Guide to Mold, Moisture, and Your Home', url: 'https://www.epa.gov/mold', publisher: 'EPA' },
      { title: 'Vedacit: Guia técnico de diagnóstico de umidade e infiltração', url: 'https://www.vedacit.com.br/', publisher: 'Vedacit' },
    ],
  },
  {
    num: 42,
    slug: 'alimentacao-de-apoio-quando-oferecer-quanto-e-o-que-nunca-dar',
    file: 'docs/artigos/042-alimentacao-de-apoio-abelhas-sem-ferrao.md',
    publishedAt: '2025-04-06T12:00:00.000Z',
    metaTitle: 'Alimentação de apoio para abelhas | PratiGuide',
    metaDescription: 'Saiba quando oferecer xarope 1:1 para abelhas sem ferrão, as doses por espécie, como evitar forídeos e os 6 alimentos proibidos.',
    targetQuestion: 'Quando e como oferecer alimentação de apoio para abelhas sem ferrão com segurança?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa Amazônia Oriental: Alimentação suplementar de meliponíneos', url: 'https://www.embrapa.br/amazonia-oriental', publisher: 'Embrapa' },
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
