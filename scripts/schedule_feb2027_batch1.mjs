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
    existingId: 382,
    slug: 'lixar-e-acabar-madeira-grao-certo-poeira-e-verniz-sem-marca-de-pincel',
    categorySlug: 'marcenaria',
    publishedAt: '2027-02-02T12:00:00.000Z',
    file: 'content/articles/feb2027-01-lixar-e-acabar-madeira.md',
    excerpt: 'Sequência de lixas sem pular grãos, remoção correta da poeira fina e aplicação de verniz ou óleo na madeira sem marcas de pincel.',
    metaTitle: 'Lixar e acabar madeira: grão certo e verniz sem marca',
    metaDescription: 'Aprenda a sequência correta de lixas (80 a 320), limpeza de poeira fina e aplicação de verniz ou óleo na madeira sem marcas de pincel.',
    entities: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo'],
  },
  {
    slug: 'backup-externo-na-casa-de-um-parente-copia-fora-de-casa-sem-pagar',
    categorySlug: 'homelab-self-hosting-nas',
    publishedAt: '2027-02-03T12:00:00.000Z',
    file: 'content/articles/feb2027-02-backup-externo-casa-parente.md',
    excerpt: 'Monte uma cópia externa criptografada na casa de um parente usando mini PC, Tailscale ou WireGuard e Restic ou BorgBackup sem pagar nuvem.',
    metaTitle: 'Backup externo na casa de um parente sem pagar nuvem',
    metaDescription: 'Guia prático para criar um backup offsite criptografado com Tailscale e Restic ou BorgBackup na casa de um parente sem mensalidade de nuvem.',
    entities: ['backup', 'backup 3-2-1', 'homelab', 'NAS', 'VPN', 'servidor caseiro'],
  },
  {
    slug: 'automacao-do-banheiro-exaustor-por-umidade-e-luz-noturna-sem-ofuscar',
    categorySlug: 'automacao-residencial-local-sem-nuvem',
    publishedAt: '2027-02-05T12:00:00.000Z',
    file: 'content/articles/feb2027-03-automacao-banheiro-exaustor-umidade.md',
    excerpt: 'Automatize o exaustor do banheiro por variação de umidade e configure luz noturna suave sem depender da nuvem usando Home Assistant e Zigbee.',
    metaTitle: 'Automação do banheiro: exaustor por umidade e luz noturna',
    metaDescription: 'Veja como ligar o exaustor por taxa de subida de umidade e criar luz noturna suave no banheiro usando sensores Zigbee e Home Assistant local.',
    entities: ['Home Assistant', 'automação local', 'Zigbee', 'casa inteligente sem nuvem'],
  },
  {
    slug: 'golpe-do-emprego-facil-e-da-tarefa-paga-sinais-antes-do-primeiro',
    categorySlug: 'seguranca-digital-pratica',
    publishedAt: '2027-02-07T12:00:00.000Z',
    file: 'content/articles/feb2027-04-golpe-emprego-facil-tarefa-paga.md',
    excerpt: 'Entenda o roteiro do golpe da tarefa paga no WhatsApp e Telegram, identifique os sinais antes do primeiro depósito e saiba como acionar o MED.',
    metaTitle: 'Golpe do emprego fácil e da tarefa paga: sinais e defesa',
    metaDescription: 'Reconheça os sinais do golpe do emprego fácil e da tarefa paga antes de enviar Pix e veja o passo a passo para acionar o MED e proteger suas contas.',
    entities: ['golpe do Pix', 'phishing', 'autenticação em duas etapas (2FA)', 'privacidade'],
  },
  {
    existingId: 383,
    slug: 'tomate-em-vaso-sol-rega-regular-e-podridao-no-fundo-do-fruto',
    categorySlug: 'horta-produtiva',
    publishedAt: '2027-02-09T12:00:00.000Z',
    file: 'content/articles/feb2027-05-tomate-em-vaso-sol-rega-podridao.md',
    excerpt: 'Como escolher o vaso certo, garantir sol direto e estabilizar a rega do tomateiro para evitar a podridão apical (fundo preto) nos frutos.',
    metaTitle: 'Tomate em vaso: sol, rega regular e podridão no fruto',
    metaDescription: 'Guia prático de tomate em vaso: tamanho mínimo, horas de sol, substrato drenante e como prevenir a podridão apical com rega regular e cálcio.',
    entities: ['manutenção preventiva'],
  },
  {
    slug: 'hospedarias-de-imigrantes-fora-de-sao-paulo-acervos-de-outros-estados',
    categorySlug: 'genealogia-historia-da-familia',
    publishedAt: '2027-02-10T12:00:00.000Z',
    file: 'content/articles/feb2027-06-hospedarias-imigrantes-fora-sp.md',
    excerpt: 'Onde pesquisar listas de imigrantes na Ilha das Flores (RJ), Juiz de Fora (MG), Espírito Santo, Rio Grande do Sul, Paraná e outros estados.',
    metaTitle: 'Hospedarias de imigrantes fora de São Paulo: onde buscar',
    metaDescription: 'Descubra como pesquisar registros da Ilha das Flores (SIAN), Minas Gerais, Espírito Santo, Rio Grande do Sul e Paraná para achar seu ancestral.',
    entities: ['árvore genealógica', 'registro civil', 'FamilySearch', 'ancestral', 'homônimo'],
  },
  {
    slug: 'ducha-higienica-e-assento-sanitario-trocas-simples-sem-vazamento',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    publishedAt: '2027-02-12T12:00:00.000Z',
    file: 'content/articles/feb2027-07-ducha-higienica-assento-sanitario.md',
    excerpt: 'Passo a passo para trocar ducha higiênica com fita veda-rosca no sentido certo e instalar assento sanitário alinhado sem vazamentos nem folga.',
    metaTitle: 'Ducha higiênica e assento sanitário: troca sem vazamento',
    metaDescription: 'Aprenda a trocar a ducha higiênica com 8 a 10 voltas de fita veda-rosca e instalar o assento sanitário certo em menos de 30 minutos sem vazamento.',
    entities: ['manutenção preventiva', 'vedação', 'registro de água', 'ferramentas básicas', 'segurança no reparo'],
  },
  {
    slug: 'melgueira-e-sobreninho-quando-dar-mais-espaco-para-mel-e-para-cria',
    categorySlug: 'meliponicultura-abelhas-sem-ferrao',
    publishedAt: '2027-02-14T12:00:00.000Z',
    file: 'content/articles/feb2027-08-melgueira-e-sobreninho.md',
    excerpt: 'Saiba o momento exato de colocar sobreninho e melgueira na caixa racional sem esfriar a cria nem atrair forídeos no seu meliponário.',
    metaTitle: 'Melgueira e sobreninho: quando dar espaço na caixa racional',
    metaDescription: 'Veja os sinais objetivos para instalar sobreninho e melgueira em abelhas sem ferrão sem resfriar a cria e quando retirar módulos no inverno.',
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
  console.log('FEB2027_SCHEDULED:', {
    id: result.id,
    slug: result.slug,
    publishedAt: result.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
    action: existing ? 'updated' : 'created',
  })
}

console.log('FEB2027_IDS:', createdOrUpdatedIds.join(','))
process.exit(0)
