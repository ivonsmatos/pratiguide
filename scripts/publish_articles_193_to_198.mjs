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
    num: 193,
    slug: 'vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores',
    file: 'docs/artigos/193-vlans-casa-sem-complicar-separar-iot-visitas-computadores.md',
    publishedAt: '2026-03-25T12:00:00.000Z',
    metaTitle: 'VLANs em casa: separar IoT e visitas | PratiGuide',
    metaDescription: 'Configure 3 VLANs simples em casa (Principal, IoT e Visitantes) com OPNsense, switch 802.1Q, mDNS para TV/impressora e regras seguras sem complicar.',
    targetQuestion: 'Como configurar VLANs em casa de forma simples para separar dispositivos IoT, visitantes e computadores sem quebrar TVs e impressoras?',
    terms: ['homelab', 'self-hosting', 'privacidade', 'backup 3-2-1'],
    sources: [
      { title: 'OPNsense Official Documentation: VLANs, Firewall Rules and Aliases', url: 'https://docs.opnsense.org/manual/other-interfaces.html', publisher: 'OPNsense Project' },
      { title: 'IEEE 802.1Q Standard: Bridges and Bridged Networks (VLAN Tagging Overview)', url: 'https://1.ieee802.org/tsn/802-1q/', publisher: 'IEEE 802.1 Working Group' },
      { title: 'CISA / NSA: Securing Home Networks and Network Segmentation Recommendations', url: 'https://www.cisa.gov/resources-tools/resources/securing-home-network', publisher: 'CISA' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Redes Domésticas e IoT)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 194,
    slug: 'integrar-tv-som-e-projetor-em-uma-cena-de-cinema-sem-nuvem',
    file: 'docs/artigos/194-integrar-tv-som-projetor-cena-cinema-sem-nuvem.md',
    publishedAt: '2026-03-27T12:00:00.000Z',
    metaTitle: 'Cena de cinema local: TV, som e projetor | PratiGuide',
    metaDescription: 'Integre TV, soundbar, receiver, projetor, luzes e cortina em uma cena Modo Cinema 100% local no Home Assistant usando IP, IR local e sensor de Watts.',
    targetQuestion: 'Como integrar TV, som, projetor, iluminação e cortina em uma cena de cinema 100% local no Home Assistant sem erros de liga/desliga?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'Home Assistant Official Documentation: Broadlink Local IR/RF Integration', url: 'https://www.home-assistant.io/integrations/broadlink/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Official Documentation: Media Player, Apple TV and LG webOS Integrations', url: 'https://www.home-assistant.io/integrations/#media-player', publisher: 'Home Assistant' },
      { title: 'ESPHome Official Documentation: Remote Transmitter (Infrared Control)', url: 'https://esphome.io/components/remote_transmitter.html', publisher: 'ESPHome / Open Home Foundation' },
      { title: 'HDMI Forum: Consumer Electronics Control (HDMI-CEC) and eARC Technical Overview', url: 'https://www.hdmi.org/spec21sub/enhancedaudioreturnchannel', publisher: 'HDMI Licensing Administrator' },
    ],
  },
  {
    num: 195,
    slug: 'perdeu-acesso-a-conta-recuperacao-sem-cair-no-golpe-do-suporte',
    file: 'docs/artigos/195-perdeu-acesso-conta-recuperacao-sem-golpe-suporte.md',
    publishedAt: '2026-03-29T12:00:00.000Z',
    metaTitle: 'Perdeu acesso à conta? Recupere sem golpe | PratiGuide',
    metaDescription: 'Recupere Instagram, WhatsApp, Gmail, Apple ou Microsoft pelos canais oficiais sem cair no golpe do falso suporte pago, e saiba quando usar o Procon.',
    targetQuestion: 'Como recuperar uma conta invadida ou bloqueada de Instagram, WhatsApp, Gmail, Apple ou Microsoft pelos canais oficiais sem cair no golpe do falso suporte?',
    terms: ['phishing', 'privacidade', 'gerenciador de senhas'],
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Contas Invadidas e Golpes)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Google Account Help: Tips to Complete Account Recovery Steps', url: 'https://support.google.com/accounts/answer/7299973', publisher: 'Google' },
      { title: 'Instagram Help Center: Hacked Instagram Accounts (Official Recovery Flow)', url: 'https://help.instagram.com/149494825257596', publisher: 'Meta / Instagram' },
      { title: 'Consumidor.gov.br (MJSP): Registro Oficial de Reclamações', url: 'https://www.consumidor.gov.br/', publisher: 'Gov.br / Senacon' },
    ],
  },
  {
    num: 196,
    slug: 'software-de-genealogia-gedcom-backup-e-por-que-nao-depender-de-um',
    file: 'docs/artigos/196-software-genealogia-gedcom-backup-nao-depender-unico-site.md',
    publishedAt: '2026-04-01T12:00:00.000Z',
    metaTitle: 'Software de genealogia, GEDCOM e backup | PratiGuide',
    metaDescription: 'Saiba por que não depender de um único site de genealogia: use Gramps ou RootsMagic offline, exporte GEDCOM UTF-8 com mídias e proteja sua árvore.',
    targetQuestion: 'Como escolher software de genealogia offline, usar o formato GEDCOM com backup de mídias e evitar perder sua árvore ao depender de um único site?',
    terms: ['árvore genealógica', 'ancestral', 'backup 3-2-1'],
    sources: [
      { title: 'FamilySearch GEDCOM Specifications: Official GEDCOM 5.5.1 and GEDCOM 7.0 Standard', url: 'https://gedcom.io/', publisher: 'FamilySearch / GEDCOM' },
      { title: 'Gramps Project: Official User Manual (Backups, GEDCOM and Media Packages)', url: 'https://gramps-project.org/wiki/', publisher: 'Gramps Project' },
      { title: 'RootsMagic Documentation: Essentials, FamilySearch TreeShare and GEDCOM Exchange', url: 'https://help.rootsmagic.com/', publisher: 'RootsMagic' },
      { title: 'Library of Congress: Digital Preservation Guidance for Personal Family Archives', url: 'https://www.loc.gov/preservation/digital/', publisher: 'Library of Congress' },
    ],
  },
  {
    num: 197,
    slug: 'pintar-azulejo-porta-e-grade-tinta-certa-e-preparo-para-nao-descascar',
    file: 'docs/artigos/197-pintar-azulejo-porta-grade-tinta-certa-preparo.md',
    publishedAt: '2026-04-03T12:00:00.000Z',
    metaTitle: 'Pintar azulejo, porta e grade sem descascar | PratiGuide',
    metaDescription: 'Escolha a tinta e o fundo certos para azulejo (epóxi), porta de madeira (esmalte base água) e grade de ferro (zarcão ou galvite) sem descascar.',
    targetQuestion: 'Qual tinta, primer e preparo usar para pintar azulejo, porta de madeira e grade de ferro em casa com acabamento resistente e sem descascar?',
    terms: ['manutenção preventiva', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'ABRAFATI: Guia Técnico de Preparo de Superfícies e Pintura Imobiliária', url: 'https://abrafati.com.br/', publisher: 'ABRAFATI' },
      { title: 'ABNT NBR 13245: Tintas para Construção Civil (Execução de Pinturas)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Suvinil: Boletim Técnico de Tinta Epóxi em Azulejos e Esmaltes', url: 'https://www.suvinil.com.br/', publisher: 'Suvinil / BASF' },
      { title: 'Coral: Fichas Técnicas de Preparo de Metais, Galvanizados e Madeiras', url: 'https://www.coral.com.br/', publisher: 'AkzoNobel / Coral' },
    ],
  },
  {
    num: 198,
    slug: 'ferramentas-do-meliponicultor-kit-basico-formao-fumigador-sem-fumaca',
    file: 'docs/artigos/198-ferramentas-meliponicultor-kit-basico-formao-utensilios.md',
    publishedAt: '2026-04-05T12:00:00.000Z',
    metaTitle: 'Ferramentas do meliponicultor: kit básico | PratiGuide',
    metaDescription: 'Monte o kit básico do meliponicultor sem gastar à toa: formão de inox, fita crepe, seringa para mel, por que não usar fumaça e higiene entre caixas.',
    targetQuestion: 'Quais ferramentas compõem o kit básico e higiênico do meliponicultor e por que não se deve usar fumigador com fumaça em abelhas sem ferrão?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Equipamentos e Higiene)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Boas Práticas de Manejo e Colheita Higiênica na Meliponicultura', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'USP / Laboratório de Abelhas (IB-USP): Criação Racional de Abelhas Sem Ferrão', url: 'https://www.ib.usp.br/abelhas/', publisher: 'Universidade de São Paulo' },
      { title: 'SEBRAE: Manual de Boas Práticas e Biossegurança para Meliponicultores', url: 'https://sebrae.com.br/', publisher: 'SEBRAE' },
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
