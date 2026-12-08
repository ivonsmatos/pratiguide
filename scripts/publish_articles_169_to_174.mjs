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
    num: 169,
    slug: 'servidor-de-arquivos-para-a-familia-pastas-permissoes-e-cotas-simples',
    file: 'docs/artigos/169-servidor-arquivos-familia-pastas-permissoes-cotas.md',
    publishedAt: '2026-01-28T12:00:00.000Z',
    metaTitle: 'Servidor de arquivos para a família (NAS) | PratiGuide',
    metaDescription: 'Organize seu NAS doméstico com contas individuais, 4 pastas claras (Pessoal, Família, Mídia, Backups), lixeira SMB, snapshots e cotas simples.',
    targetQuestion: 'Como organizar pastas, permissões de usuários, lixeira de rede e cotas simples em um servidor de arquivos (NAS) para toda a família?',
    terms: ['NAS', 'homelab', 'servidor caseiro', 'backup 3-2-1', 'self-hosting'],
    sources: [
      { title: 'TrueNAS SCALE Documentation: Managing SMB Shares and ZFS Quotas', url: 'https://www.truenas.com/docs/scale/scaletutorials/shares/smb/', publisher: 'TrueNAS' },
      { title: 'Samba Official Documentation: SMB3 Security and Recycle VFS Module', url: 'https://www.samba.org/samba/docs/current/man-html/vfs_recycle.8.html', publisher: 'Samba Team' },
      { title: 'OpenMediaVault Documentation: Shared Folders and Filesystem Quotas', url: 'https://docs.openmediavault.org/', publisher: 'OpenMediaVault' },
      { title: 'CERT.br: Recomendações contra Ransomware em Redes Domésticas', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 170,
    slug: 'sensor-de-qualidade-do-ar-em-casa-co2-umidade-e-quando-ventilar',
    file: 'docs/artigos/170-sensor-qualidade-ar-casa-co2-umidade-ventilar.md',
    publishedAt: '2026-01-30T12:00:00.000Z',
    metaTitle: 'Sensor de qualidade do ar: CO2 e umidade | PratiGuide',
    metaDescription: 'Monitore CO2 real (NDIR) e umidade em casa: saiba quando ventilar o quarto ou escritório, evitar mofo e escolher sensores locais para Home Assistant.',
    targetQuestion: 'Como monitorar CO2 real e umidade dentro de casa com sensores locais para saber a hora certa de ventilar e evitar mofo?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'WHO: Global Air Quality Guidelines (PM2.5 and Indoor Air)', url: 'https://www.who.int/publications/i/item/9789240034228', publisher: 'OMS / WHO' },
      { title: 'ASHRAE: Ventilation for Acceptable Indoor Air Quality (Standard 62.2)', url: 'https://www.ashrae.org/technical-resources/standards-and-guidelines', publisher: 'ASHRAE' },
      { title: 'Harvard T.H. Chan School of Public Health: COGfx Study on Indoor CO2', url: 'https://cogfx.sph.harvard.edu/', publisher: 'Harvard University' },
      { title: 'AirGradient Documentation: NDIR CO2 vs eCO2 Sensors', url: 'https://www.airgradient.com/documentation/', publisher: 'AirGradient' },
    ],
  },
  {
    num: 171,
    slug: 'cookies-rastreamento-e-modo-anonimo-o-que-cada-um-realmente-esconde',
    file: 'docs/artigos/171-cookies-rastreamento-modo-anonimo-o-que-esconde.md',
    publishedAt: '2026-02-01T12:00:00.000Z',
    metaTitle: 'Cookies, rastreamento e modo anônimo | PratiGuide',
    metaDescription: 'Descubra o que o modo anônimo realmente esconde, como cookies de terceiros e fingerprinting funcionam e 5 ajustes práticos para cortar o rastreamento.',
    targetQuestion: 'O que o modo anônimo do navegador realmente esconde, como funcionam cookies de terceiros e fingerprinting e como reduzir o rastreamento online?',
    terms: ['privacidade', 'phishing'],
    sources: [
      { title: 'EFF: Cover Your Tracks (Browser Fingerprinting and Trackers)', url: 'https://coveryourtracks.eff.org/', publisher: 'EFF' },
      { title: 'Mozilla: Total Cookie Protection and Enhanced Tracking Protection', url: 'https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop', publisher: 'Mozilla' },
      { title: 'Google Chrome Help: Como funciona a navegação anônima', url: 'https://support.google.com/chrome/answer/9845881', publisher: 'Google' },
      { title: 'CERT.br / NIC.br: Fascículo de Privacidade na Internet', url: 'https://cartilha.cert.br/fasciculos/privacidade/fasciculo-privacidade.pdf', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 172,
    slug: 'preservar-cartas-cadernos-e-receitas-o-acervo-que-nao-esta-em-cartorio',
    file: 'docs/artigos/172-preservar-cartas-cadernos-receitas-acervo-familiar.md',
    publishedAt: '2026-02-04T12:00:00.000Z',
    metaTitle: 'Preservar cartas, cadernos e receitas | PratiGuide',
    metaDescription: 'Conserve cartas antigas, cadernos de receitas e bilhetes da família sem plastificar nem usar durex: higienização a seco, guarda alcalina e transcrição.',
    targetQuestion: 'Como preservar fisicamente, digitalizar e transcrever cartas antigas, cadernos de receitas e documentos afetivos da família sem danificar o papel?',
    terms: ['árvore genealógica', 'ancestral', 'backup'],
    sources: [
      { title: 'Library of Congress: Care, Handling, and Storage of Paper Collections', url: 'https://www.loc.gov/preservation/care/paper.html', publisher: 'Library of Congress' },
      { title: 'CONARQ / Arquivo Nacional: Recomendações para Preservação de Acervos', url: 'https://www.gov.br/conarq/pt-br', publisher: 'Arquivo Nacional' },
      { title: 'NEDCC: Preservation Leaflets (Storage Methods and Handling Practices)', url: 'https://www.nedcc.org/free-resources/preservation-leaflets/overview', publisher: 'NEDCC' },
      { title: 'FamilySearch: Preserving Family Records, Letters and Journals', url: 'https://www.familysearch.org/en/wiki/Preserving_Family_Records', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 173,
    slug: 'pressao-da-agua-fraca-ou-forte-demais-arejador-registro-e-redutor',
    file: 'docs/artigos/173-pressao-agua-fraca-ou-forte-arejador-registro-redutor.md',
    publishedAt: '2026-02-06T12:00:00.000Z',
    metaTitle: 'Pressão da água fraca ou forte demais | PratiGuide',
    metaDescription: 'Diagnostique e resolva pressão de água fraca ou forte demais: limpeza de arejador, registro, redutor de vazão, VRP e quando usar pressurizador.',
    targetQuestion: 'Como resolver pressão da água fraca ou forte demais em casa usando limpeza de arejador, registro correto, válvula redutora de pressão ou pressurizador?',
    terms: ['vedação', 'manutenção preventiva', 'ferramentas básicas'],
    sources: [
      { title: 'ABNT NBR 5626: Sistemas Prediais de Água Fria e Água Quente', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Deca / Dexco: Manual Técnico de Pressão de Funcionamento (m.c.a.)', url: 'https://www.deca.com.br/', publisher: 'Deca' },
      { title: 'Lorenzetti: Manual de Duchas, Pressurizadores e Redutor de Pressão', url: 'https://www.lorenzetti.com.br/', publisher: 'Lorenzetti' },
      { title: 'SABESP: Manual Técnico de Instalações Hidráulicas Prediais', url: 'https://www.sabesp.com.br/', publisher: 'SABESP' },
    ],
  },
  {
    num: 174,
    slug: 'multiplicar-o-meliponario-aos-poucos-plano-de-crescimento-em-1-ano',
    file: 'docs/artigos/174-multiplicar-meliponario-aos-poucos-plano-1-ano.md',
    publishedAt: '2026-02-08T12:00:00.000Z',
    metaTitle: 'Multiplicar o meliponário em 1 ano | PratiGuide',
    metaDescription: 'Plano realista de 12 meses para crescer de 2 para 5 ou 6 colônias fortes de abelhas sem ferrão sem perder enxames no inverno, com divisões cruzadas.',
    targetQuestion: 'Como planejar o crescimento seguro de um meliponário em 1 ano multiplicando colônias aos poucos sem enfraquecer as matrizes?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 sobre Manejo de Abelhas Nativas', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'A.B.E.L.H.A.: Manejo Sustentável e Divisão de Colônias', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'Embrapa Meio-Norte: Boas Práticas de Multiplicação de Abelhas sem Ferrão', url: 'https://www.embrapa.br/busca-de-publicacoes', publisher: 'Embrapa' },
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
