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
    num: 157,
    slug: 'organizando-cabos-rack-caseiro-e-etiquetas-homelab-que-da-para-manter',
    file: 'docs/artigos/157-organizando-cabos-rack-caseiro-etiquetas-homelab.md',
    publishedAt: '2025-12-31T12:00:00.000Z',
    metaTitle: 'Cabos, rack caseiro e etiquetas no homelab | PratiGuide',
    metaDescription: 'Organize cabos, fontes e etiquetas do homelab para dar manutenção sem derrubar a rede: velcro, patch cords curtos, código de cores e ficha de IPs.',
    targetQuestion: 'Como organizar cabos, fontes de energia, etiquetas e um rack caseiro no homelab para facilitar a manutenção do dia a dia?',
    terms: ['homelab', 'servidor caseiro', 'NAS', 'backup 3-2-1', 'self-hosting'],
    sources: [
      { title: 'BICSI / TIA-568: Structured Cabling Best Practices', url: 'https://www.bicsi.org/', publisher: 'BICSI' },
      { title: 'Schneider Electric / APC: UPS and Surge Protector Guidelines', url: 'https://www.se.com/br/pt/faqs/', publisher: 'Schneider Electric' },
      { title: 'Clamper: Guia de Proteção contra Surtos Elétricos (DPS)', url: 'https://www.clamper.com.br/', publisher: 'Clamper' },
      { title: 'Backblaze: Drive Labeling and Maintenance Practices', url: 'https://www.backblaze.com/blog/', publisher: 'Backblaze' },
    ],
  },
  {
    num: 158,
    slug: 'matter-sobre-thread-na-pratica-promessas-limites-e-quando-esperar',
    file: 'docs/artigos/158-matter-sobre-thread-pratica-promessas-limites.md',
    publishedAt: '2026-01-02T12:00:00.000Z',
    metaTitle: 'Matter sobre Thread na prática e limites | PratiGuide',
    metaDescription: 'Entenda o que Matter sobre Thread já entrega bem no Home Assistant, seus limites atuais no Brasil frente ao Zigbee e quando vale comprar ou esperar.',
    targetQuestion: 'Como funciona Matter sobre Thread na prática hoje, quais são seus limites reais frente ao Zigbee e quando vale adotar ou esperar?',
    terms: ['Matter', 'Thread', 'Zigbee', 'Home Assistant', 'automação local'],
    sources: [
      { title: 'Connectivity Standards Alliance: Matter Specification Overview', url: 'https://csa-iot.org/all-solutions/matter/', publisher: 'CSA' },
      { title: 'Thread Group: What Is Thread and Border Routers', url: 'https://www.threadgroup.org/What-is-Thread', publisher: 'Thread Group' },
      { title: 'Home Assistant Documentation: Matter Integration', url: 'https://www.home-assistant.io/integrations/matter/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Documentation: Thread and Multiprotocol Advisory', url: 'https://www.home-assistant.io/integrations/thread/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 159,
    slug: 'limpeza-digital-de-fim-de-ano-contas-antigas-apps-e-permissoes',
    file: 'docs/artigos/159-limpeza-digital-fim-de-ano-contas-apps-permissoes.md',
    publishedAt: '2026-01-04T12:00:00.000Z',
    metaTitle: 'Limpeza digital anual: contas e permissões | PratiGuide',
    metaDescription: 'Faça uma faxina digital em 90 minutos: revogue apps terceiros, expulse sessões antigas, corte permissões no celular, feche contas paradas e cheque backups.',
    targetQuestion: 'Como fazer uma limpeza digital completa de fim de ano revisando contas antigas, aplicativos, permissões de privacidade e sessões conectadas?',
    terms: ['privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'backup', 'phishing'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro de limpeza digital anual em 6 etapas (90 minutos)',
      items: [
        { title: 'Etapa 1: Expulsar dispositivos antigos e sessões esquecidas', description: 'Revise Google, Apple ID, Microsoft e WhatsApp removendo celulares e PCs antigos.' },
        { title: 'Etapa 2: Revogar apps terceiros (Entrar com Google/Apple) e extensões', description: 'Corte tokens antigos com acesso a e-mail, Drive ou navegador.' },
        { title: 'Etapa 3: Desinstalar apps parados e reduzir permissões no celular', description: 'Retire localização o tempo todo, contatos e galeria aberta de apps secundários.' },
        { title: 'Etapa 4: Encerrar contas abandonadas e trocar senhas repetidas', description: 'Use a busca do e-mail e o relatório do gerenciador de senhas.' },
        { title: 'Etapa 5: Auditar assinaturas, cartões salvos e exposição pública', description: 'Cancele cobranças esquecidas e prefira cartão virtual em compras pontuais.' },
        { title: 'Etapa 6: Confirmar backups, número de recuperação e códigos 2FA', description: 'Garanta que você consegue recuperar tudo se perder o aparelho amanhã.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'ANPD: Direitos do Titular na LGPD (Lei nº 13.709/2018)', url: 'https://www.gov.br/anpd/pt-br', publisher: 'ANPD / Gov.br' },
      { title: 'Google Account Help: Checkup de Segurança e Apps de Terceiros', url: 'https://support.google.com/accounts/answer/46526', publisher: 'Google' },
      { title: 'EFF Surveillance Self-Defense: Protecting Devices and Accounts', url: 'https://ssd.eff.org/', publisher: 'Electronic Frontier Foundation' },
    ],
  },
  {
    num: 160,
    slug: 'erros-mais-comuns-ao-copiar-arvores-prontas-da-internet',
    file: 'docs/artigos/160-erros-comuns-copiar-arvores-prontas-internet.md',
    publishedAt: '2026-01-07T12:00:00.000Z',
    metaTitle: 'Erros ao copiar árvores prontas na internet | PratiGuide',
    metaDescription: 'Evite copiar homônimos, pulos de geração e sobrenomes inventados de árvores online: veja os 7 erros mais comuns e como validar cada pista com documentos.',
    targetQuestion: 'Quais são os erros mais comuns ao copiar árvores genealógicas prontas da internet e como validar pistas sem contaminar sua pesquisa?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'homônimo', 'registro civil'],
    sources: [
      { title: 'FamilySearch Research Wiki: Evaluate the Evidence', url: 'https://www.familysearch.org/en/wiki/Evaluate_the_Evidence', publisher: 'FamilySearch' },
      { title: 'Board for Certification of Genealogists: Genealogical Proof Standard', url: 'https://bcgcertification.org/ethics-standards/', publisher: 'BCG' },
      { title: 'National Genealogical Society: Guidelines for Compiled Genealogies', url: 'https://www.ngsgenealogy.org/free-resources/guidelines/', publisher: 'NGS' },
      { title: 'Gramps Project: Open-Source Genealogy Software', url: 'https://gramps-project.org/wiki/index.php/Main_Page', publisher: 'Gramps' },
    ],
  },
  {
    num: 161,
    slug: 'pequenos-reparos-em-drywall-furo-de-bucha-batida-de-porta-e-remendo',
    file: 'docs/artigos/161-pequenos-reparos-drywall-bucha-batida-porta-remendo.md',
    publishedAt: '2026-01-09T12:00:00.000Z',
    metaTitle: 'Reparos em drywall: furo, porta e remendo | PratiGuide',
    metaDescription: 'Conserte drywall em casa sem trincas nem marca na tinta: furo de bucha, batida de maçaneta com remendo borboleta, apoio interno para buracos grandes e lixa.',
    targetQuestion: 'Como fazer pequenos reparos em drywall para tampar furo de bucha, batida de maçaneta ou buracos maiores sem deixar marcas visíveis na pintura?',
    terms: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo'],
    sources: [
      { title: 'ABNT NBR 15758: Sistemas Construtivos em Chapas de Gesso para Drywall', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Associação Brasileira do Drywall: Manual Técnico de Manutenção', url: 'https://drywall.org.br/', publisher: 'Associação Brasileira do Drywall' },
      { title: 'Placo / Saint-Gobain Brasil: Guia de Tratamento de Juntas e Reparos', url: 'https://www.placo.com.br/', publisher: 'Placo do Brasil' },
      { title: 'Knauf Brasil: Manual de Sistemas Drywall e Fixação de Cargas', url: 'https://knauf.com.br/', publisher: 'Knauf Brasil' },
    ],
  },
  {
    num: 162,
    slug: 'erros-de-iniciante-que-matam-colonias-e-como-corrigir-a-tempo',
    file: 'docs/artigos/162-erros-iniciante-matam-colonias-como-corrigir.md',
    publishedAt: '2026-01-11T12:00:00.000Z',
    metaTitle: 'Erros que matam colônias de abelhas nativas | PratiGuide',
    metaDescription: 'Veja os 8 erros de iniciante que matam colônias de abelhas sem ferrão (forídeos, excesso de abertura, xarope errado, caixa grande) e como resgatar a tempo.',
    targetQuestion: 'Quais são os erros de iniciante que mais matam colônias de abelhas sem ferrão e como reconhecer os sinais cedo para salvar o enxame?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa Amazônia Oriental: Controle de Forídeos em Meliponários', url: 'https://www.embrapa.br/busca-de-publicacoes', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Boas Práticas na Criação de Abelhas Nativas', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'CONAMA: Resolução nº 496/2020 sobre Criação de Abelhas Nativas', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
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
