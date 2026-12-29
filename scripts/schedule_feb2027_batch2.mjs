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

function markdownBodyToLexical(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const children = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('## ')) {
      children.push(heading(trimmed.slice(3).trim(), 'h2'))
      i++
      continue
    }

    if (trimmed.startsWith('### ')) {
      children.push(heading(trimmed.slice(4).trim(), 'h3'))
      i++
      continue
    }

    if (trimmed.startsWith('|')) {
      const tableLines = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim())
        i++
      }
      if (tableLines.length >= 2) {
        const headers = tableLines[0].split('|').map((s) => s.trim()).filter(Boolean)
        const rows = tableLines
          .slice(2)
          .map((r) => r.split('|').map((s) => s.trim()).filter(Boolean))
          .filter((r) => r.length > 0)
        const formattedItems = rows.map((cols) =>
          cols.map((val, idx) => (headers[idx] ? `**${headers[idx]}**: ${val}` : val)).join(' | '),
        )
        if (formattedItems.length) children.push(listNode(formattedItems, false))
      }
      continue
    }

    if (trimmed.startsWith('- ')) {
      const items = []
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2).trim())
        i++
      }
      children.push(listNode(items, false))
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      children.push(listNode(items, true))
      continue
    }

    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('|') &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    if (paraLines.length) children.push(paragraph(paraLines.join(' ')))
  }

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

function parseMarkdownArticle(filePath, meta) {
  const raw = readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n')
  if (raw.includes('—')) {
    throw new Error(`Travessão encontrado em ${filePath}`)
  }

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : meta.title

  const directMatch = raw.match(/##\s+Resposta direta\n+([\s\S]*?)(?=\n##\s+)/)
  const directAnswer = directMatch ? directMatch[1].trim().replace(/\n+/g, ' ').replace(/\*\*/g, '') : ''

  const takeawaysMatch = raw.match(/##\s+Pontos-chave\n+([\s\S]*?)(?=\n##\s+)/)
  const keyTakeaways = takeawaysMatch
    ? takeawaysMatch[1]
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('- '))
        .map((l) => ({ text: l.slice(2).trim().replace(/\*\*/g, '') }))
    : []

  const faqMatch = raw.match(/##\s+Perguntas frequentes \(FAQ\)\n+([\s\S]*?)(?=\n##\s+Fontes|$)/)
  const faqItems = []
  if (faqMatch) {
    const blocks = faqMatch[1].split(/\n###\s+/).map((b) => b.trim()).filter(Boolean)
    for (const block of blocks) {
      const cleaned = block.replace(/^###\s+/, '')
      const [qLine, ...rest] = cleaned.split('\n')
      const question = qLine.trim()
      const answer = rest.join(' ').trim().replace(/\s+/g, ' ')
      if (question && answer) faqItems.push({ question, answer })
    }
  }

  const sourcesMatch = raw.match(/##\s+Fontes\n+([\s\S]*)$/)
  const sourceItems = []
  if (sourcesMatch) {
    for (const line of sourcesMatch[1].split('\n')) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('- ')) continue
      const body = trimmed.slice(2).trim()
      const [left, url] = body.split('|').map((s) => s.trim())
      if (left && url) {
        const pubMatch = left.match(/\(([^)]+)\)\s*$/)
        const publisher = pubMatch ? pubMatch[1].trim() : ''
        const srcTitle = pubMatch ? left.replace(/\s*\([^)]+\)\s*$/, '').trim() : left
        sourceItems.push({ title: srcTitle, url, publisher })
      }
    }
  }

  const bodyStart = raw.indexOf('## Pontos-chave')
  const firstBodyH2 = raw.indexOf('\n## ', bodyStart + 10)
  const faqStart = raw.indexOf('\n## Perguntas frequentes (FAQ)')
  const mainBodyMd =
    firstBodyH2 !== -1 && faqStart !== -1 ? raw.slice(firstBodyH2 + 1, faqStart).trim() : raw

  const content = [{ blockType: 'richText', body: markdownBodyToLexical(mainBodyMd) }]
  if (faqItems.length) content.push({ blockType: 'faq', items: faqItems })
  if (sourceItems.length) content.push({ blockType: 'sources', items: sourceItems })

  return {
    title,
    excerpt: meta.excerpt,
    publishedAt: meta.publishedAt,
    lastFactCheckedAt: '2026-12-29T12:00:00.000Z',
    entities: idsFor(meta.entities),
    answer: {
      directAnswer,
      speakableSummary: directAnswer,
      keyTakeaways,
    },
    seo: {
      metaTitle: meta.metaTitle,
      metaDescription: meta.metaDescription,
    },
    content,
  }
}

const batch = [
  {
    existingId: 384,
    slug: 'pelo-areia-e-odor-em-casa-pequena-limpeza-que-funciona-sem-perfume-forte',
    categorySlug: 'pets-pratico',
    publishedAt: '2027-02-16T12:00:00.000Z',
    file: 'content/articles/feb2027-09-pelo-areia-odor-casa-pequena.md',
    excerpt: 'Rotina prática de 10 minutos, limpeza enzimática e escolha de caixa de areia para controlar pelo e odor em apartamento sem usar perfumes fortes.',
    metaTitle: 'Pelo, areia e odor em casa pequena sem perfume forte',
    metaDescription: 'Aprenda a controlar pelo, areia e odor de pets em casa pequena com limpeza enzimática, aspirador HEPA e rotina curta sem irritar o olfato do animal.',
    entities: ['manutenção preventiva'],
  },
  {
    slug: 'servidor-de-e-mail-em-casa-por-que-quase-nunca-vale-a-pena-e-o-que',
    categorySlug: 'homelab-self-hosting-nas',
    publishedAt: '2027-02-17T12:00:00.000Z',
    file: 'content/articles/feb2027-10-servidor-email-em-casa.md',
    excerpt: 'Entenda por que porta 25 bloqueada e IP dinâmico inviabilizam servidor de e-mail residencial e como ter domínio próprio com backup local no NAS.',
    metaTitle: 'Servidor de e-mail em casa: por que evitar e o que usar',
    metaDescription: 'Veja os 5 bloqueios técnicos de hospedar e-mail em IP residencial e a alternativa prática com domínio próprio, SPF/DKIM/DMARC e backup IMAP no homelab.',
    entities: ['homelab', 'NAS', 'self-hosting', 'Docker', 'backup 3-2-1', 'servidor caseiro'],
  },
  {
    slug: 'botao-de-ajuda-silencioso-para-idosos-socorro-local-sem-mensalidade',
    categorySlug: 'automacao-residencial-local-sem-nuvem',
    publishedAt: '2027-02-19T12:00:00.000Z',
    file: 'content/articles/feb2027-11-botao-ajuda-silencioso-idosos.md',
    excerpt: 'Monte um botão de ajuda silencioso para idosos usando Zigbee e Home Assistant local com alerta crítico no celular e aviso interno sem mensalidade.',
    metaTitle: 'Botão de ajuda silencioso para idosos sem mensalidade',
    metaDescription: 'Guia prático para instalar botão SOS Zigbee com Home Assistant local, notificação crítica no celular e aviso luminoso interno sem pagar mensalidade.',
    entities: ['Home Assistant', 'automação local', 'Zigbee', 'casa inteligente sem nuvem'],
  },
  {
    slug: 'grupo-de-investimento-em-cripto-lucro-prometido-e-saque-sempre',
    categorySlug: 'seguranca-digital-pratica',
    publishedAt: '2027-02-21T12:00:00.000Z',
    file: 'content/articles/feb2027-12-grupo-investimento-cripto-golpe.md',
    excerpt: 'Como identificar grupos falsos de investimento em cripto no WhatsApp e Telegram, por que o saque sempre trava e o que fazer se você já transferiu.',
    metaTitle: 'Grupo de investimento em cripto: sinais do golpe e defesa',
    metaDescription: 'Entenda como funciona o golpe do grupo VIP de criptomoedas com saque bloqueado por falsas taxas e veja como contestar Pix, denunciar e se proteger.',
    entities: ['golpe do Pix', 'phishing', 'privacidade', 'autenticação em duas etapas (2FA)'],
  },
  {
    existingId: 385,
    slug: 'trilha-perto-de-casa-agua-lanterna-mapa-offline-e-aviso-para-alguem',
    categorySlug: 'bicicleta-e-ar-livre',
    publishedAt: '2027-02-23T12:00:00.000Z',
    file: 'content/articles/feb2027-13-trilha-perto-de-casa-agua-lanterna-mapa.md',
    excerpt: 'Os 4 itens essenciais para trilhas curtas perto de casa: quantidade certa de água, lanterna de cabeça, mapa offline no celular e aviso de retorno.',
    metaTitle: 'Trilha perto de casa: água, lanterna, mapa offline e aviso',
    metaDescription: 'Checklist prático para trilhas curtas sem sustos: como baixar mapa offline, calcular água, definir hora de retorno e evitar riscos de cabeça d agua.',
    entities: ['manutenção preventiva'],
  },
  {
    slug: 'sesmarias-e-registros-de-terras-a-fazenda-do-ancestral-nos-arquivos',
    categorySlug: 'genealogia-historia-da-familia',
    publishedAt: '2027-02-24T12:00:00.000Z',
    file: 'content/articles/feb2027-14-sesmarias-registros-de-terras.md',
    excerpt: 'Como localizar fazendas e sítios de ancestrais usando cartas de sesmaria (SILB e SIAN), Registro Paroquial de Terras (1854-1860) e cartórios de imóveis.',
    metaTitle: 'Sesmarias e registros de terras: ache a fazenda ancestral',
    metaDescription: 'Passo a passo para pesquisar sesmarias no SILB e SIAN, Registro Paroquial de Terras (1854-1860) nos arquivos estaduais e cadeia dominial em cartórios.',
    entities: ['árvore genealógica', 'registro civil', 'FamilySearch', 'ancestral', 'homônimo'],
  },
  {
    slug: 'aquecedor-a-gas-que-so-liga-ao-abrir-e-fechar-o-chuveiro-filtro-crivo',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    publishedAt: '2027-02-26T12:00:00.000Z',
    file: 'content/articles/feb2027-15-aquecedor-gas-vazao-minima-filtro-crivo.md',
    excerpt: 'Faça o teste do balde em 60 segundos, limpe o crivo do chuveiro e o filtro de água fria do aquecedor a gás para resolver falhas de vazão mínima.',
    metaTitle: 'Aquecedor a gás só liga abrindo e fechando o chuveiro',
    metaDescription: 'Descubra como diagnosticar vazão mínima no aquecedor a gás, limpar crivo e filtro de água fria com segurança e saber quando chamar assistência autorizada.',
    entities: ['manutenção preventiva', 'registro de água', 'ferramentas básicas', 'segurança no reparo'],
  },
  {
    slug: 'de-tronco-para-caixa-racional-transferencia-com-a-ordem-certa-dos',
    categorySlug: 'meliponicultura-abelhas-sem-ferrao',
    publishedAt: '2027-02-28T12:00:00.000Z',
    file: 'content/articles/feb2027-16-de-tronco-para-caixa-racional.md',
    excerpt: 'Passo a passo para transferir abelhas sem ferrão de tronco ou isca para caixa racional respeitando a ordem dos discos de cria e evitando forídeos.',
    metaTitle: 'De tronco para caixa racional: ordem certa dos discos',
    metaDescription: 'Aprenda a fazer transferência segura de abelhas sem ferrão mantendo a posição correta dos discos de cria, vedação contra forídeos e manejo pós-transferência.',
    entities: ['abelha sem ferrão', 'meliponário', 'caixa racional', 'jataí', 'mandaçaia', 'uruçu', 'colônia', 'meliponicultura'],
  },
]

const users = await payload.find({
  collection: 'users',
  limit: 1,
  depth: 0,
  overrideAccess: true,
})
const authorId = users.docs[0]?.id

const categories = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 100,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const categoryIdBySlug = new Map(categories.docs.map((c) => [String(c.slug), c.id]))

const createdOrUpdatedIds = []

for (const item of batch) {
  const data = parseMarkdownArticle(item.file, item)
  const categoryId = categoryIdBySlug.get(item.categorySlug)
  if (!categoryId) throw new Error('Categoria não encontrada: ' + item.categorySlug)

  let existing = null
  if (item.existingId) {
    const foundById = await payload.find({
      collection: 'articles',
      locale: 'pt',
      draft: true,
      where: { id: { equals: item.existingId } },
      limit: 1,
      depth: 0,
      select: { id: true },
      overrideAccess: true,
    })
    existing = foundById.docs[0] ?? null
  }
  if (!existing) {
    const foundBySlug = await payload.find({
      collection: 'articles',
      locale: 'pt',
      draft: true,
      where: { slug: { equals: item.slug } },
      limit: 1,
      depth: 0,
      select: { id: true },
      overrideAccess: true,
    })
    existing = foundBySlug.docs[0] ?? null
  }

  const payloadData = {
    manualPublishOnly: false,
    originLocale: 'pt',
    localOnly: false,
    ...data,
    slug: item.slug,
    category: categoryId,
    author: authorId,
    _status: 'draft',
  }

  let result
  if (existing) {
    result = await payload.update({
      collection: 'articles',
      id: existing.id,
      locale: 'pt',
      data: payloadData,
      draft: true,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  } else {
    result = await payload.create({
      collection: 'articles',
      locale: 'pt',
      data: payloadData,
      draft: true,
      depth: 0,
      select: { slug: true, publishedAt: true },
      overrideAccess: true,
      context: { skipTranslation: true },
    })
  }

  createdOrUpdatedIds.push(result.id)
  console.log('FEB2027_B2_SCHEDULED:', {
    id: result.id,
    slug: result.slug,
    publishedAt: result.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
    action: existing ? 'updated' : 'created',
  })
}

console.log('FEB2027_B2_IDS:', createdOrUpdatedIds.join(','))
process.exit(0)
