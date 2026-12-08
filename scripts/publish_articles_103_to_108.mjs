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
    num: 103,
    slug: 'containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto',
    file: 'docs/artigos/103-containers-ou-maquinas-virtuais.md',
    publishedAt: '2025-08-27T12:00:00.000Z',
    metaTitle: 'Containers ou máquinas virtuais no lab | PratiGuide',
    metaDescription: 'Saiba quando usar containers Docker, LXC ou máquinas virtuais (VM) no Proxmox e homelab para economizar RAM, facilitar backups e isolar serviços.',
    targetQuestion: 'Quando escolher containers (Docker/LXC) ou máquinas virtuais (VM) em cada projeto do homelab?',
    terms: ['Docker', 'homelab', 'self-hosting', 'servidor caseiro', 'NAS', 'backup 3-2-1', 'RAID', 'rede local'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Regra de decisão em 5 perguntas para cada projeto do homelab',
      items: [
        { title: 'Passo 1: Checar se precisa de outro sistema operacional (HAOS, Windows, FreeBSD)', description: 'Se exige kernel próprio ou appliance completo (Home Assistant OS / OPNsense), use VM.' },
        { title: 'Passo 2: Verificar se existe imagem Docker oficial pronta', description: 'Para Immich, Nextcloud, Vaultwarden, Jellyfin e Frigate, Docker Compose é mais leve e rápido.' },
        { title: 'Passo 3: Avaliar exposição pública e isolamento de segurança', description: 'Serviços expostos ou testes arriscados ganham camada extra dentro de uma VM dedicada.' },
        { title: 'Passo 4: Conferir necessidade de compartilhar GPU integrada (Quick Sync)', description: 'Containers no mesmo host Linux compartilham facilmente /dev/dri entre vários apps.' },
        { title: 'Passo 5: Combinar Proxmox VE + VM HAOS + VM Docker + backup 3-2-1', description: 'Une snapshots de VM com leveza e portabilidade de containers sem desperdiçar RAM.' },
      ],
    },
    sources: [
      { title: 'Proxmox VE Official Administration Guide: KVM Virtual Machines vs LXC Containers', url: 'https://pve.proxmox.com/pve-docs/', publisher: 'Proxmox' },
      { title: 'Docker Official Documentation: Overview of Containers vs Virtual Machines', url: 'https://docs.docker.com/get-started/docker-overview/', publisher: 'Docker' },
      { title: 'Home Assistant Official Documentation: Recommended Installation Methods', url: 'https://www.home-assistant.io/installation/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 104,
    slug: 'automacao-do-portao-e-da-garagem-com-confirmacao-de-estado-aberto',
    file: 'docs/artigos/104-automacao-portao-garagem-estado.md',
    publishedAt: '2025-08-29T12:00:00.000Z',
    metaTitle: 'Portão automático com sensor de estado | PratiGuide',
    metaDescription: 'Automatize o portão da garagem no Home Assistant localmente com relé de contato seco, sensor magnético blindado de estado aberto/fechado e fotocélula.',
    targetQuestion: 'Como automatizar o portão da garagem localmente no Home Assistant com confirmação real de estado aberto/fechado?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'sensor', 'Zigbee', 'MQTT', 'Matter', 'Thread'],
    sources: [
      { title: 'Home Assistant Official Documentation: Template Cover Integration', url: 'https://www.home-assistant.io/integrations/cover.template/', publisher: 'Home Assistant' },
      { title: 'ESPHome Official Documentation: Template Cover and GPIO Inching Pulse', url: 'https://esphome.io/components/cover/template.html', publisher: 'ESPHome' },
      { title: 'Shelly Official Knowledge Base: Shelly 1 Dry Contact Garage Door Setup', url: 'https://kb.shelly.cloud/', publisher: 'Shelly' },
    ],
  },
  {
    num: 105,
    slug: 'idosos-e-golpes-digitais-conversa-combinados-e-travas-no-banco',
    file: 'docs/artigos/105-idosos-e-golpes-digitais.md',
    publishedAt: '2025-08-31T12:00:00.000Z',
    metaTitle: 'Idosos e golpes digitais: guia prático | PratiGuide',
    metaDescription: 'Proteja pais e avós contra golpes de falso filho, falsa central bancária e consignado no Brasil com travas no banco, Meu INSS e combinados acolhedores.',
    targetQuestion: 'Como proteger pais e avós contra golpes digitais no Brasil com combinados respeitosos e travas bancárias?',
    terms: ['golpe do Pix', 'phishing', 'privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'backup', 'VPN'],
    sources: [
      { title: 'Banco Central do Brasil: Limites do Pix, MED e Sistema Registrato', url: 'https://www.bcb.gov.br/', publisher: 'Banco Central do Brasil' },
      { title: 'INSS / Gov.br: Bloqueio de Benefício para Empréstimo Consignado (Meu INSS)', url: 'https://www.gov.br/inss/', publisher: 'INSS / Gov.br' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet e Guia para a Melhor Idade', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Febraban: Campanha Antifraude para Idosos e Segurança Bancária', url: 'https://antifraudes.febraban.org.br/', publisher: 'Febraban' },
    ],
  },
  {
    num: 106,
    slug: 'jornais-antigos-nascimentos-casamentos-obituarios-e-notas-sociais',
    file: 'docs/artigos/106-jornais-antigos-genealogia.md',
    publishedAt: '2025-09-03T12:00:00.000Z',
    metaTitle: 'Jornais antigos na genealogia no Brasil | PratiGuide',
    metaDescription: 'Use a Hemeroteca Digital Brasileira e arquivos estaduais para encontrar obituários, missas de 7º dia, casamentos e anúncios de ancestrais sem erro de OCR.',
    targetQuestion: 'Como pesquisar nascimentos, casamentos, obituários e notas sociais em jornais antigos do Brasil?',
    terms: ['árvore genealógica', 'ancestral', 'homônimo', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Pesquisa eficiente na Hemeroteca Digital em 5 passos',
      items: [
        { title: 'Passo 1: Filtrar por Estado e década da vida adulta antes de pesquisar', description: 'Evita milhares de homônimos e revela jornais pequenos do interior.' },
        { title: 'Passo 2: Usar aspas e testar grafias antigas (ph, th, y, z, consoantes dobradas)', description: 'Pesquise também sobrenomes isolados junto ao nome da cidade.' },
        { title: 'Passo 3: Contornar erros de OCR buscando parentes raros, endereços ou datas de óbito', description: 'Folheie os 3 a 10 dias após a data da morte para achar a missa de 7º dia.' },
        { title: 'Passo 4: Ampliar para acervos estaduais, grandes jornais e almanaques históricos', description: 'Consulte APESP, Hemeroteca Catarinense/PR, Estadão, Folha e Almanak Laemmert.' },
        { title: 'Passo 5: Salvar o recorte em alta resolução com citação completa e checar homônimos', description: 'Confirme cônjuge, pais ou endereço antes de ligar a notícia à sua árvore.' },
      ],
    },
    sources: [
      { title: 'Fundação Biblioteca Nacional: Hemeroteca Digital Brasileira', url: 'https://bndigital.bn.gov.br/hemeroteca-digital/', publisher: 'Biblioteca Nacional' },
      { title: 'Arquivo Público do Estado de São Paulo (APESP): Acervo de Jornais Históricos', url: 'https://www.arquivoestado.sp.gov.br/', publisher: 'APESP' },
      { title: 'FamilySearch Research Wiki: Jornais Históricos do Brasil', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 107,
    slug: 'trocar-resistencia-lampada-interruptor-e-tomada-com-seguranca-total',
    file: 'docs/artigos/107-trocar-resistencia-lampada-interruptor-tomada.md',
    publishedAt: '2025-09-05T12:00:00.000Z',
    metaTitle: 'Trocar resistência, tomada e lâmpada | PratiGuide',
    metaDescription: 'Troque lâmpada, resistência de chuveiro, interruptor e tomada NBR 14136 com segurança: desligue disjuntor, teste ausência de tensão e respeite 10 A vs 20 A.',
    targetQuestion: 'Como trocar resistência de chuveiro, lâmpada, interruptor e tomada em casa com segurança elétrica total?',
    terms: ['segurança no reparo', 'disjuntor', 'quadro de luz', 'ferramentas básicas', 'manutenção preventiva', 'vedação', 'registro de água', 'sifão'],
    sources: [
      { title: 'ABNT NBR 5410: Instalações Elétricas de Baixa Tensão', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 14136: Plugues e Tomadas para Uso Doméstico (10 A e 20 A)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Cartilha de Segurança Elétrica Residencial', url: 'https://abracopel.org/', publisher: 'Abracopel' },
    ],
  },
  {
    num: 108,
    slug: 'inverno-e-seca-manejo-sazonal-para-a-colonia-nao-enfraquecer',
    file: 'docs/artigos/108-inverno-e-seca-manejo-sazonal.md',
    publishedAt: '2025-09-07T12:00:00.000Z',
    metaTitle: 'Inverno e seca na meliponicultura | PratiGuide',
    metaDescription: 'Proteja suas abelhas sem ferrão no inverno frio e na estação seca: retire melgueiras vazias, evite abrir a caixa, entenda a diapausa e use xarope certo.',
    targetQuestion: 'Como manejar colônias de abelhas sem ferrão no inverno e na estação seca para evitar enfraquecimento?',
    terms: ['meliponicultura', 'colônia', 'abelha sem ferrão', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas (Manejo Sazonal e Diapausa)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa Clima Temperado / Meio Ambiente: Manejo de Abelhas sem Ferrão no Inverno', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Alimentação Suplementar', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
