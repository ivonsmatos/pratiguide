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
    num: 151,
    slug: 'como-montar-um-homelab-silencioso-para-apartamento-pequeno',
    file: 'docs/artigos/151-homelab-silencioso-apartamento-pequeno.md',
    publishedAt: '2025-12-17T12:00:00.000Z',
    metaTitle: 'Homelab silencioso em apartamento pequeno | PratiGuide',
    metaDescription: 'Monte um homelab silencioso abaixo de 30 dB em apartamento: mini PC com SSD, switch fanless, pés antivibração, ventilação correta e escolha de HDs.',
    targetQuestion: 'Como montar um homelab silencioso e compacto para apartamento pequeno sem sofrer com ruído de ventoinhas nem calor excessivo?',
    terms: ['homelab', 'servidor caseiro', 'NAS', 'self-hosting', 'Docker', 'backup 3-2-1'],
    sources: [
      { title: 'Noctua: Acoustics, Airflow and Fan Sizing Guidelines', url: 'https://noctua.at/en/support/faqs', publisher: 'Noctua' },
      { title: 'Backblaze: Drive Temperature and Hard Drive Reliability Analysis', url: 'https://www.backblaze.com/blog/hard-drive-temperature-does-it-matter/', publisher: 'Backblaze' },
      { title: 'Proxmox VE Documentation: Host System Administration', url: 'https://pve.proxmox.com/pve-docs/', publisher: 'Proxmox Server Solutions' },
      { title: 'Western Digital: WD Red Plus Acoustic Specifications', url: 'https://www.westerndigital.com/products/internal-drives/wd-red-plus-sata-3-5-hdd', publisher: 'Western Digital' },
    ],
  },
  {
    num: 152,
    slug: 'zigbee-com-repetidores-mapa-da-rede-sinal-fraco-e-dispositivos-que',
    file: 'docs/artigos/152-zigbee-repetidores-mapa-rede-sinal-fraco.md',
    publishedAt: '2025-12-19T12:00:00.000Z',
    metaTitle: 'Zigbee com repetidores: mapa e sinal forte | PratiGuide',
    metaDescription: 'Acabe com quedas na rede Zigbee: cabo extensor USB 2.0, canal longe do Wi-Fi, leitura do mapa LQI, escolha de repetidores e sensores que travam a malha.',
    targetQuestion: 'Como fortalecer uma rede Zigbee com repetidores, interpretar o mapa LQI e resolver sinal fraco ou dispositivos que derrubam a malha?',
    terms: ['Zigbee', 'coordenador Zigbee', 'Home Assistant', 'automação local'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Estabilizando uma rede Zigbee com quedas em 5 passos',
      items: [
        { title: 'Passo 1: Colocar o dongle em cabo extensor USB 2.0 de 1 a 2 m', description: 'Afasta a antena da interferência de 2,4 GHz emitida por portas USB 3.0 e gabinetes metálicos.' },
        { title: 'Passo 2: Separar o canal Zigbee do canal fixo do Wi-Fi 2,4 GHz', description: 'Trave o Wi-Fi em largura de 20 MHz no canal 1 ou 6 e use Zigbee no canal 20 ou 25.' },
        { title: 'Passo 3: Distribuir roteadores 24/7 (tomadas ou relés com neutro)', description: 'Instale 1 roteador confiável a cada 1 ou 2 cômodos sem depender de lâmpadas apagadas na parede.' },
        { title: 'Passo 4: Parear sensores a bateria já no cômodo definitivo', description: 'No Zigbee2MQTT, use Permitir entrada pelo roteador mais próximo daquele sensor.' },
        { title: 'Passo 5: Conferir mapa LQI e filtrar sensores mmWave com excesso de tráfego', description: 'Busque LQI acima de 70 nas rotas críticas e ajuste intervalos de relatório de sensores barulhentos.' },
      ],
    },
    sources: [
      { title: 'Zigbee2MQTT Documentation: Improve Network Range and Stability', url: 'https://www.zigbee2mqtt.io/guide/zigbee/improve_network_range_and_stability.html', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant ZHA: Interference Avoidance and Best Practices', url: 'https://www.home-assistant.io/integrations/zha/#zigbee-interference-avoidance-and-network-rangecoverage-optimization', publisher: 'Home Assistant' },
      { title: 'Intel White Paper: USB 3.0 Radio Frequency Interference Impact on 2.4 GHz', url: 'https://www.usb.org/sites/default/files/327216.pdf', publisher: 'Intel / USB-IF' },
      { title: 'MetaGeek: ZigBee and Wi-Fi Coexistence Guide', url: 'https://www.metageek.com/training/resources/zigbee-wifi-coexistence/', publisher: 'MetaGeek' },
    ],
  },
  {
    num: 153,
    slug: 'chaves-de-seguranca-fisicas-yubikey-e-similares-para-quem-vale-a-pena',
    file: 'docs/artigos/153-chaves-seguranca-fisicas-yubikey-para-quem-vale.md',
    publishedAt: '2025-12-21T12:00:00.000Z',
    metaTitle: 'Chave de segurança física (YubiKey): vale? | PratiGuide',
    metaDescription: 'Entenda como chaves físicas FIDO2 (YubiKey, Titan) bloqueiam phishing, quando valem a pena frente a passkeys e por que comprar sempre duas unidades.',
    targetQuestion: 'Como funcionam chaves de segurança físicas como YubiKey e Google Titan, para quem valem o investimento e como configurar sem se trancar fora?',
    terms: ['autenticação em duas etapas (2FA)', 'passkeys', 'phishing', 'gerenciador de senhas', 'privacidade'],
    sources: [
      { title: 'FIDO Alliance: How FIDO2 and WebAuthn Prevent Phishing', url: 'https://fidoalliance.org/fido2/', publisher: 'FIDO Alliance' },
      { title: 'NIST SP 800-63B: Phishing-Resistant Authenticators (AAL3)', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html', publisher: 'NIST' },
      { title: 'Yubico: Choosing a YubiKey and Genuine Verification', url: 'https://www.yubico.com/genuine/', publisher: 'Yubico' },
      { title: 'Google Safety Center: Advanced Protection Program', url: 'https://landing.google.com/advancedprotection/', publisher: 'Google' },
    ],
  },
  {
    num: 154,
    slug: 'linha-do-tempo-do-ancestral-cruze-datas-e-descubra-erros-na-arvore',
    file: 'docs/artigos/154-linha-do-tempo-ancestral-cruze-datas-erros-arvore.md',
    publishedAt: '2025-12-24T12:00:00.000Z',
    metaTitle: 'Linha do tempo do ancestral na genealogia | PratiGuide',
    metaDescription: 'Cruze datas, idades e locais em uma linha do tempo simples de 6 colunas para flagrar homônimos, erros de geração e lacunas de registros na sua árvore.',
    targetQuestion: 'Como montar a linha do tempo de um ancestral para cruzar datas, encontrar erros na árvore genealógica e descobrir documentos faltantes?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'homônimo'],
    sources: [
      { title: 'FamilySearch Research Wiki: Using Timelines in Genealogical Research', url: 'https://www.familysearch.org/en/wiki/Timelines_in_Genealogical_Research', publisher: 'FamilySearch' },
      { title: 'Board for Certification of Genealogists: Genealogical Proof Standard', url: 'https://bcgcertification.org/ethics-standards/', publisher: 'BCG' },
      { title: 'Biblioteca Nacional Digital: Hemeroteca Digital Brasileira', url: 'https://memoria.bn.gov.br/', publisher: 'Biblioteca Nacional' },
      { title: 'IBGE Cidades: Formação Administrativa dos Municípios', url: 'https://cidades.ibge.gov.br/', publisher: 'IBGE' },
    ],
  },
  {
    num: 155,
    slug: 'remover-manchas-e-riscos-de-parede-piso-e-bancada-sem-piorar-o-estrago',
    file: 'docs/artigos/155-remover-manchas-riscos-parede-piso-bancada.md',
    publishedAt: '2025-12-26T12:00:00.000Z',
    metaTitle: 'Remover manchas e riscos sem piorar danos | PratiGuide',
    metaDescription: 'Tire manchas e riscos de parede, porcelanato, laminado, mármore, granito e inox sem queimar a superfície nem fazer misturas químicas perigosas.',
    targetQuestion: 'Como remover manchas e riscos de parede, piso e bancada de pedra ou inox sem estragar o acabamento nem criar misturas químicas perigosas?',
    terms: ['manutenção preventiva', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'Anvisa: Orientações sobre Saneantes e Riscos de Misturas Caseiras', url: 'https://www.gov.br/anvisa/pt-br', publisher: 'Anvisa' },
      { title: 'Natural Stone Institute: Care, Cleaning and Poultice Stain Removal', url: 'https://www.naturalstoneinstitute.org/consumers/care/', publisher: 'Natural Stone Institute' },
      { title: 'ANFACER: Manual de Limpeza e Manutenção de Porcelanatos', url: 'https://www.anfacer.org.br/', publisher: 'ANFACER' },
      { title: 'ABRAFATI: Guia Técnico de Tintas Imobiliárias e Conservação', url: 'https://abrafati.com.br/', publisher: 'ABRAFATI' },
    ],
  },
  {
    num: 156,
    slug: 'registrar-o-meliponario-em-fotos-e-ficha-historico-de-cada-colonia',
    file: 'docs/artigos/156-registrar-meliponario-fotos-ficha-historico-colonia.md',
    publishedAt: '2025-12-28T12:00:00.000Z',
    metaTitle: 'Registrar o meliponário em fotos e ficha | PratiGuide',
    metaDescription: 'Organize o histórico de cada colônia de abelhas sem ferrão com códigos nas caixas, ficha de 8 campos e protocolo de fotos em 20 segundos sem estresse.',
    targetQuestion: 'Como registrar o histórico de cada colônia no meliponário usando ficha simples, identificação nas caixas e fotos padronizadas sem estressar as abelhas?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 sobre Abelhas Nativas sem Ferrão', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'A.B.E.L.H.A.: Boas Práticas de Manejo e Monitoramento', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'USP / Laboratório de Abelhas: Biologia e Manejo de Meliponíneos', url: 'https://www.ib.usp.br/', publisher: 'IB-USP' },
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
