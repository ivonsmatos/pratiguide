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
    num: 181,
    slug: 'adguard-home-ou-pi-hole-qual-bloqueador-de-rede-escolher',
    file: 'docs/artigos/181-adguard-home-ou-pi-hole-qual-bloqueador-escolher.md',
    publishedAt: '2026-02-25T12:00:00.000Z',
    metaTitle: 'AdGuard Home ou Pi-hole: qual escolher | PratiGuide',
    metaDescription: 'Compare AdGuard Home e Pi-hole v6 no homelab: DNS criptografado, controle parental, listas seguras Hagezi/OISD e qual bloqueador escolher para a rede.',
    targetQuestion: 'Qual bloqueador DNS de rede escolher para o homelab em casa: AdGuard Home ou Pi-hole v6?',
    terms: ['homelab', 'Docker', 'self-hosting', 'privacidade'],
    sources: [
      { title: 'AdGuard Home Official Documentation and Wiki', url: 'https://github.com/AdguardTeam/AdGuardHome/wiki', publisher: 'AdGuard Team' },
      { title: 'Pi-hole Official Documentation (v6 Architecture and Group Management)', url: 'https://docs.pi-hole.net/', publisher: 'Pi-hole LLC' },
      { title: 'Hagezi DNS Blocklists: Maintained Lists and False-Positive Guidelines', url: 'https://github.com/hagezi/dns-blocklists', publisher: 'HaGeZi' },
      { title: 'OISD Blocklist Project: Design Philosophy and Usage', url: 'https://oisd.nl/', publisher: 'OISD' },
    ],
  },
  {
    num: 182,
    slug: 'casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao',
    file: 'docs/artigos/182-casa-alugada-automacao-sem-furar-parede-caucao.md',
    publishedAt: '2026-02-27T12:00:00.000Z',
    metaTitle: 'Casa alugada: automação sem furar parede | PratiGuide',
    metaDescription: 'Automatize casa alugada sem furar parede nem perder o caução: plugs, lâmpadas, sensores Zigbee com fita Command 3M, IR local e motor de cortina clip-on.',
    targetQuestion: 'Como montar automação residencial 100% local em casa ou apartamento alugado sem furar paredes, sem alterar a elétrica e sem perder o caução?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'Lei do Inquilinato (Brasil, Lei nº 8.245/1991, Art. 23: Deveres do Locatário e Devolução do Imóvel)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8245.htm', publisher: 'Planalto / Brasil' },
      { title: '3M Command: Instruções Técnicas de Aplicação e Remoção Limpa sem Danificar Tinta', url: 'https://www.commandbrasil.com.br/', publisher: '3M Brasil' },
      { title: 'Home Assistant Documentation: Getting Started with Local Smart Home Devices', url: 'https://www.home-assistant.io/getting-started/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Supported Devices: Plugs, Bulbs, Buttons and Clip-on Curtain Motors', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 183,
    slug: 'backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado',
    file: 'docs/artigos/183-backup-fotos-familia-prova-ransomware-celular-quebrado.md',
    publishedAt: '2026-03-01T12:00:00.000Z',
    metaTitle: 'Backup de fotos à prova de ransomware | PratiGuide',
    metaDescription: 'Proteja fotos da família contra ransomware, celular quebrado e conta bloqueada com regra 3-2-1, HD offline na gaveta, snapshots ZFS e Immich local.',
    targetQuestion: 'Como montar um backup de fotos da família realmente à prova de ransomware, celular quebrado, exclusão acidental e bloqueio de conta na nuvem?',
    terms: ['backup 3-2-1', 'privacidade', 'NAS', 'self-hosting'],
    sources: [
      { title: 'CISA: StopRansomware Guide and Offline Immutable Backups', url: 'https://www.cisa.gov/stopransomware', publisher: 'CISA' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Backups e Proteção contra Ransomware)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Google Takeout Help: How to Download Your Google Data', url: 'https://support.google.com/accounts/answer/3024190', publisher: 'Google' },
      { title: 'Immich Official Documentation: Backup and Storage Strategy', url: 'https://immich.app/docs/administration/backup-and-restore/', publisher: 'Immich Project' },
    ],
  },
  {
    num: 184,
    slug: 'pesquisa-em-outro-pais-sem-viajar-arquivos-digitais-e-correspondencia',
    file: 'docs/artigos/184-pesquisa-outro-pais-sem-viajar-arquivos-digitais.md',
    publishedAt: '2026-03-04T12:00:00.000Z',
    metaTitle: 'Pesquisa genealógica no exterior online | PratiGuide',
    metaDescription: 'Encontre certidões em Portugal, Itália, Espanha e Alemanha sem viajar: arquivos digitais oficiais, busca da freguesia ou comune e modelos de pedido.',
    targetQuestion: 'Como fazer pesquisa genealógica em outro país sem viajar usando arquivos digitais oficiais e pedidos por correspondência ou e-mail?',
    terms: ['árvore genealógica', 'ancestral', 'registro civil', 'homônimo'],
    sources: [
      { title: 'Arquivo Nacional da Torre do Tombo / CRAV (Portugal): Pedidos Online de Certidões', url: 'https://crav.arquivos.pt/', publisher: 'DGLAB / Portugal' },
      { title: 'Portale Antenati (Ministero della Cultura, Itália): Archivi di Stato Italiani Online', url: 'https://antenati.cultura.gov.it/', publisher: 'Ministero della Cultura' },
      { title: 'Museu da Imigração do Estado de São Paulo: Acervo Digital de Listas de Desembarque', url: 'https://acervodigital.museudaimigracao.org.br/', publisher: 'Museu da Imigração' },
      { title: 'Arquivo Nacional (Brasil): SIAN e Base de Entrada de Estrangeiros', url: 'https://www.gov.br/arquivonacional/pt-br', publisher: 'Arquivo Nacional' },
    ],
  },
  {
    num: 185,
    slug: 'seguranca-em-altura-e-escada-reparos-no-telhado-e-na-calha-sem',
    file: 'docs/artigos/185-seguranca-altura-escada-reparos-telhado-calha.md',
    publishedAt: '2026-03-06T12:00:00.000Z',
    metaTitle: 'Segurança em escada, telhado e calha | PratiGuide',
    metaDescription: 'Evite quedas em escada doméstica, calha e telhado: regra 4:1, 3 pontos de contato, perigos de telhas frágeis e quando chamar profissional com NR-35.',
    targetQuestion: 'Quais cuidados essenciais de segurança em altura e uso de escada evitaram quedas ao limpar calhas ou fazer inspeções no telhado de casa?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'ferramentas básicas'],
    sources: [
      { title: 'Ministério do Trabalho e Emprego: Norma Regulamentadora nº 35 (NR-35: Trabalho em Altura)', url: 'https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-35-nr-35', publisher: 'MTE / Gov.br' },
      { title: 'INMETRO: Regulamento Técnico da Qualidade para Escadas Metálicas Domésticas', url: 'https://www.gov.br/inmetro/pt-br', publisher: 'INMETRO' },
      { title: 'OSHA / NIOSH: Ladder Safety Guidelines (4-to-1 Rule and Three Points of Contact)', url: 'https://www.cdc.gov/niosh/falls/ladder-safety/index.html', publisher: 'NIOSH / CDC' },
      { title: 'ABNT NBR 16308 / NBR 13430: Escadas Portáteis: Requisitos de Segurança e Ensaios', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 186,
    slug: 'especies-regionais-ameacadas-criacao-conservacionista-com',
    file: 'docs/artigos/186-especies-regionais-ameacadas-criacao-conservacionista.md',
    publishedAt: '2026-03-08T12:00:00.000Z',
    metaTitle: 'Abelhas ameaçadas e manejo conservacionista | PratiGuide',
    metaDescription: 'Entenda as regras da criação conservacionista de abelhas sem ferrão ameaçadas: área natural, CONAMA 496/2020, poluição genética e apoio legal.',
    targetQuestion: 'Quais são as regras éticas, biológicas e legais da criação conservacionista de espécies regionais ameaçadas de abelhas sem ferrão no Brasil?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'mandaçaia'],
    sources: [
      { title: 'Ministério do Meio Ambiente (MMA): Portaria MMA nº 148/2022 (Fauna Ameaçada de Extinção)', url: 'https://www.gov.br/icmbio/pt-br', publisher: 'MMA / ICMBio' },
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'Catálogo de Abelhas Moure (UFPR / CRIA): Distribuição Geográfica das Abelhas Neotropicais', url: 'https://moure.cria.org.br/', publisher: 'UFPR / CRIA' },
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Conservação e Genética)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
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
