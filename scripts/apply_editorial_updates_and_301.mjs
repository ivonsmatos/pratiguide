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

function textNode(text, format = 0) {
  const clean = (format & 16) !== 0 ? text : text.replace(/\*\*/g, '')
  return { mode: 'normal', text: clean, type: 'text', style: '', detail: 0, format, version: 1 }
}

function linkNode(label, url) {
  return {
    type: 'link',
    version: 3,
    fields: { url, newTab: true, linkType: 'custom' },
    format: '',
    indent: 0,
    direction: null,
    children: [textNode(label)],
  }
}

function internalOrExternalLinkNode(label, url) {
  return {
    type: 'link',
    version: 3,
    fields: { url, newTab: /^https?:\/\//.test(url), linkType: 'custom' },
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
      nodes.push(internalOrExternalLinkNode(match[2], match[3]))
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

function stripBlockIds(value) {
  if (Array.isArray(value)) return value.map(stripBlockIds)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      if (k === 'id' && typeof v === 'string' && v.length >= 16) continue
      out[k] = stripBlockIds(v)
    }
    return out
  }
  return value
}

async function insertParagraphInArticle({
  id,
  locale,
  urlMarker,
  paragraphText,
  afterHeadingSubstring,
  insertAtEndOfFirstRichText = false,
}) {
  const doc = await payload.findByID({
    collection: 'articles',
    id,
    locale,
    draft: false,
    depth: 0,
    overrideAccess: true,
  })
  if (!doc) throw new Error(`Article #${id} (${locale}) not found`)

  const content = Array.isArray(doc.content) ? structuredClone(doc.content) : []
  if (JSON.stringify(content).includes(urlMarker)) {
    console.log(`ALREADY_PRESENT #${id} [${locale}] (${urlMarker})`)
    return doc.slug
  }

  const rtIdx = content.findIndex((b) => b?.blockType === 'richText' && b?.body?.root?.children)
  if (rtIdx === -1) throw new Error(`No richText block found on #${id} [${locale}]`)

  const children = content[rtIdx].body.root.children
  const newPara = paragraph(paragraphText)

  if (afterHeadingSubstring) {
    // Find heading matching substring, then insert right before the next heading (or at end of block)
    const hIdx = children.findIndex(
      (n) =>
        n?.type === 'heading' &&
        (n.children || [])
          .map((c) => c?.text || '')
          .join('')
          .toLowerCase()
          .includes(afterHeadingSubstring.toLowerCase()),
    )
    if (hIdx !== -1) {
      let insertIdx = children.length
      for (let j = hIdx + 1; j < children.length; j++) {
        if (children[j]?.type === 'heading') {
          insertIdx = j
          break
        }
      }
      children.splice(insertIdx, 0, newPara)
    } else {
      children.push(newPara)
    }
  } else if (insertAtEndOfFirstRichText) {
    children.push(newPara)
  } else {
    // Insert right before the 2nd heading (or after first 2 nodes)
    const secondH = children.findIndex((n, idx) => idx > 0 && n?.type === 'heading')
    if (secondH > 0) {
      children.splice(secondH, 0, newPara)
    } else {
      children.push(newPara)
    }
  }

  await payload.update({
    collection: 'articles',
    id,
    locale,
    data: {
      content: stripBlockIds(content),
      _status: 'published',
    },
    draft: false,
    overrideAccess: true,
    context: { skipTranslation: true },
  })
  console.log(`UPDATED #${id} [${locale}] -> /${locale}/${doc.slug} (marker=${urlMarker})`)
  return doc.slug
}

// 1. Update #299 (PT) - estoquecond.com.br (title untouched!)
await insertParagraphInArticle({
  id: 299,
  locale: 'pt',
  urlMarker: 'estoquecond.com.br',
  paragraphText:
    'Antes de sair consertando cômodo por cômodo, vale separar 15 minutos para reunir ferramentas, buchas, parafusos, vedantes e fitas já existentes em casa em caixas ou bandejas identificadas. Esse controle prévio ajuda a [organizar o estoque de materiais](https://estoquecond.com.br/) de forma prática, evita compras duplicadas na loja de construção e impede que um reparo simples fique parado pela metade por falta de um anel de vedação ou parafuso que já estava guardado em outra gaveta.',
})

// 2. Update #125 (PT) - unionecondominios.com.br (title untouched, no artificial heading!)
await insertParagraphInArticle({
  id: 125,
  locale: 'pt',
  urlMarker: 'unionecondominios.com.br',
  afterHeadingSubstring: 'Como transformar o calendário em rotina',
  paragraphText:
    'Em imóveis residenciais que fazem parte de condomínios, separar o que cabe ao morador e o que compete à administração coletiva evita atrasos em reparos críticos: a conservação interna da unidade (quadro de luz, vedação de janelas e box, sifões e mangueira de gás) é responsabilidade do proprietário ou inquilino, enquanto fachada, prumadas, impermeabilização de lajes comuns e reservatórios coletivos seguem o plano predial da ABNT NBR 5674. Para quem participa de assembleias ou quer alinhar esse calendário com a rotina do prédio, vale consultar também [orientações de manutenção em condomínios](https://unionecondominios.com.br/) ao planejar vistorias periódicas.',
})

// 3. Update #173 (PT) - condominioparquebrasil.org.br (title untouched, brand natural anchor!)
await insertParagraphInArticle({
  id: 173,
  locale: 'pt',
  urlMarker: 'condominioparquebrasil.org.br',
  afterHeadingSubstring: 'Soluções corretas para pressão excessiva',
  paragraphText:
    'Em prédios e condomínios residenciais, equilibrar a pressão da água e adotar restritores de vazão também é um gesto prático de consumo responsável e boa convivência, pois evita desperdício coletivo, ruídos de golpe de aríete que incomodam apartamentos vizinhos e sobrecarga nas prumadas compartilhadas. Iniciativas comunitárias de transparência e manutenção predial, como os conteúdos informativos do [Condomínio Parque Brasil](https://condominioparquebrasil.org.br/), mostram como comunicar cedo sinais de vazamento ou variação de pressão ajuda síndicos e moradores a reduzir a conta de água e evitar reparos emergenciais.',
})

// 4. Update #133 (EN) - scaledata.com.br/pt-br/insights (title untouched, no endorsement!)
await insertParagraphInArticle({
  id: 133,
  locale: 'en',
  urlMarker: 'scaledata.com.br/pt-br/insights',
  afterHeadingSubstring: 'Step 5:',
  paragraphText:
    'Beyond filesystem checksums and off-site replication, keeping long-term backups trustworthy also depends on clear validation routines, documented retention rules, and consistent quality checks across your data repositories. For readers looking to explore broader organizational practices in Portuguese, you can check [data governance and data quality insights](https://scaledata.com.br/pt-br/insights) covering validation workflows and data lifecycle controls.',
})

// 5. Create or update legitimate standalone article #301 (PT) - meupdi.app.br/o-que-e-pdi
function parseStandaloneArticle(filePath) {
  const raw = readFileSync(filePath, 'utf8')
  if (raw.includes('—')) throw new Error(`Em-dash proibido encontrado em ${filePath}`)

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch[1].trim()
  const directMatch = raw.match(/\*\*Resposta direta:\*\*\s*(.+)$/m)
  const directAnswer = directMatch[1].trim().replace(/\*\*/g, '')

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

  const takeaways = (sections.get('Pontos-chave') || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqItems = []
  for (const block of (sections.get('Perguntas frequentes (FAQ)') || '').split(/\r?\n###\s+/).filter(Boolean)) {
    const cleaned = block.replace(/^###\s+/, '')
    const nl = cleaned.indexOf('\n')
    if (nl === -1) continue
    faqItems.push({
      question: cleaned.slice(0, nl).trim().replace(/\*\*/g, ''),
      answer: cleaned.slice(nl + 1).trim().replace(/\r?\n+/g, ' ').replace(/\*\*/g, ''),
    })
  }

  const contentBlocks = []
  let currentNodes = []
  const flushRichText = () => {
    if (currentNodes.length) {
      contentBlocks.push({ blockType: 'richText', body: richText(currentNodes) })
      currentNodes = []
    }
  }
  const skipSections = new Set(['Pontos-chave', 'Perguntas frequentes (FAQ)', 'Fontes'])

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
        const language = line.slice(3).trim() || 'text'
        i++
        const codeLines = []
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        if (i < lines.length) i++
        flushRichText()
        contentBlocks.push({ blockType: 'code', language, code: codeLines.join('\n').trim() })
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
          .map((l) => l.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()))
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
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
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
      if (paraLines.length) currentNodes.push(paragraph(paraLines.join(' ')))
    }
  }
  flushRichText()

  contentBlocks.push({ blockType: 'faq', items: faqItems })
  contentBlocks.push({
    blockType: 'sources',
    items: [
      { title: '1EdTech Consortium: Open Badges Specification (Verifiable Digital Credentials)', url: 'https://www.1edtech.org/standards/open-badges', publisher: '1EdTech' },
      { title: 'UNESCO: Guidelines on Digital Credentials and Recognition of Prior Learning', url: 'https://www.unesco.org/', publisher: 'UNESCO' },
      { title: 'ENAP: Trilhas de Aprendizagem e Desenvolvimento de Competências', url: 'https://www.escolavirtual.gov.br/', publisher: 'ENAP / Gov.br' },
      { title: 'Arquivo Nacional / CONARQ: Preservação de Documentos Digitais e PDF/A', url: 'https://www.gov.br/conarq/pt-br', publisher: 'CONARQ / Arquivo Nacional' },
    ],
  })

  return { title, directAnswer, takeaways, contentBlocks }
}

const slug301 =
  'como-organizar-e-proteger-evidencias-digitais-de-aprendizagem-e-desenvolvimento-profissional'
const parsed301 = parseStandaloneArticle(
  'docs/artigos/301-organizar-proteger-evidencias-aprendizagem-desenvolvimento.md',
)

const authors = await payload.find({ collection: 'authors', limit: 1, overrideAccess: true })
const authorId = authors.docs[0].id
const allGlossary = await payload.find({
  collection: 'glossary',
  limit: 200,
  pagination: false,
  overrideAccess: true,
})
const glossaryIdByTerm = new Map(allGlossary.docs.map((g) => [String(g.term), g.id]))
const entities301 = ['backup', 'backup 3-2-1', 'privacidade']
  .map((t) => glossaryIdByTerm.get(t))
  .filter(Boolean)

const data301 = {
  title: parsed301.title,
  slug: slug301,
  excerpt:
    'Organize certificados, badges, portfólio e feedbacks em um acervo pessoal portátil com nomes padronizados, provas verificáveis e backup 3-2-1.',
  category: 3, // Segurança Digital Prática (guarda e proteção de evidências digitais)
  author: authorId,
  publishedAt: '2026-02-25T12:00:00.000Z',
  lastFactCheckedAt: '2026-12-08',
  hasAffiliateLinks: false,
  entities: entities301,
  content: parsed301.contentBlocks,
  seo: {
    metaTitle: 'Organizar evidências de aprendizagem | PratiGuide',
    metaDescription:
      'Organize certificados, badges, portfólio e feedbacks em um acervo pessoal portátil com nomes padronizados, provas verificáveis e backup 3-2-1.',
    noIndex: false,
  },
  answer: {
    targetQuestion:
      'Como organizar e proteger certificados, portfólio e evidências digitais de aprendizagem e desenvolvimento profissional sem perder histórico?',
    directAnswer: parsed301.directAnswer,
    keyTakeaways: parsed301.takeaways,
    speakableSummary: parsed301.directAnswer,
  },
  _status: 'published',
}

const existing301 = await payload.find({
  collection: 'articles',
  locale: 'pt',
  where: { slug: { equals: slug301 } },
  limit: 1,
  overrideAccess: true,
})

if (existing301.docs[0]) {
  const updated = await payload.update({
    collection: 'articles',
    id: existing301.docs[0].id,
    locale: 'pt',
    data: data301,
    draft: false,
    overrideAccess: true,
    context: { skipTranslation: true },
  })
  console.log('ARTICLE_301_UPDATED:', { id: updated.id, slug: updated.slug })
} else {
  const created = await payload.create({
    collection: 'articles',
    locale: 'pt',
    data: data301,
    draft: false,
    overrideAccess: true,
    context: { skipTranslation: true },
  })
  console.log('ARTICLE_301_CREATED:', { id: created.id, slug: created.slug })
}

process.exit(0)
