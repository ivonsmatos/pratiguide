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

function bulletList(items) {
  return {
    type: 'list',
    listType: 'bullet',
    start: 1,
    tag: 'ul',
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
      children,
      direction: null,
    },
  }
}

function parseMarkdownArticle(filePath, config) {
  const md = readFileSync(filePath, 'utf8')
  if (md.includes('—')) {
    throw new Error(`Em-dash encontrado em ${filePath}`)
  }

  const title = md.match(/^#\s+(.+)$/m)[1].trim()
  const slug = md.match(/^Slug PT:\s+(.+)$/m)[1].trim()
  const metaTitle = md.match(/^Meta title \([^)]+\):\s+(.+)$/m)[1].trim()
  const metaDescription = md.match(/^Meta description \([^)]+\):\s+(.+)$/m)[1].trim()

  const sectionChunks = md.split(/^## /m).slice(1)
  const sections = new Map()
  for (const chunk of sectionChunks) {
    const [secTitle, ...rest] = chunk.split(/\r?\n/)
    sections.set(secTitle.trim(), rest.join('\n').trim())
  }

  const directAnswer = sections.get('Resposta direta (DirectAnswer)')
  const takeaways = sections
    .get('Pontos principais (Key takeaways)')
    .split(/\r?\n/)
    .filter((l) => l.startsWith('- '))
    .map((l) => ({ text: l.replace(/^- /, '').trim() }))
  const speakableSummary = sections.get('Resumo falável (TL;DR)')

  const faqItems = sections
    .get('Perguntas frequentes (FAQ)')
    .split(/^### /m)
    .slice(1)
    .map((part) => {
      const [q, ...ans] = part.split(/\r?\n/)
      return { question: q.trim(), answer: ans.join(' ').trim() }
    })

  const skipTitles = new Set([
    'Resposta direta (DirectAnswer)',
    'Pontos principais (Key takeaways)',
    'Resumo falável (TL;DR)',
    'Perguntas frequentes (FAQ)',
    'Fontes oficiais consultadas',
    'Próximo passo',
  ])

  const contentBlocks = []
  let currentNodes = []
  function flushRichText() {
    if (currentNodes.length) {
      contentBlocks.push({ blockType: 'richText', body: richText(currentNodes) })
      currentNodes = []
    }
  }

  for (const [secTitle, secBody] of sections.entries()) {
    if (skipTitles.has(secTitle)) continue
    currentNodes.push(heading(secTitle, 'h2'))
    const lines = secBody.split(/\r?\n/)
    let i = 0
    while (i < lines.length) {
      const line = lines[i].trim()
      if (!line || line.startsWith('![')) {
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
        const headers = tableLines[0].split('|').slice(1, -1).map((c) => c.trim())
        const rows = tableLines.slice(2).map((row) => row.split('|').slice(1, -1).map((c) => c.trim()))
        const formattedRows = rows.map((row) =>
          row.map((cell, idx) => `**${headers[idx]}:** ${cell}`).join(' · '),
        )
        currentNodes.push(bulletList(formattedRows))
        continue
      }
      if (line.startsWith('- ')) {
        const listItems = []
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          listItems.push(lines[i].trim().replace(/^- (?:\[[ xX]\]\s+)?/, ''))
          i++
        }
        currentNodes.push(bulletList(listItems))
        continue
      }
      const paraLines = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !lines[i].trim().startsWith('- ') &&
        !lines[i].trim().startsWith('![')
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

  contentBlocks.push({ blockType: 'faq', items: faqItems })
  contentBlocks.push({ blockType: 'sources', items: config.sources })

  const nextStepBody = sections
    .get('Próximo passo')
    .split(/\r?\n---\r?\n/)[0]
    .trim()
  contentBlocks.push({
    blockType: 'richText',
    body: richText([heading('Próximo passo', 'h2'), paragraph(nextStepBody)]),
  })

  return {
    title,
    slug,
    excerpt: metaDescription,
    publishedAt: config.publishedAt,
    lastFactCheckedAt: '2026-12-06',
    hasAffiliateLinks: false,
    entities: idsFor(config.terms),
    content: contentBlocks,
    seo: {
      metaTitle,
      metaDescription,
      noIndex: false,
    },
    answer: {
      targetQuestion: config.targetQuestion,
      directAnswer,
      keyTakeaways: takeaways,
      speakableSummary,
    },
    _status: 'published',
  }
}

const batch = [
  {
    num: 11,
    file: 'docs/artigos/011-vaso-sanitario-vazando-ou-com-descarga-fraca.md',
    publishedAt: '2025-01-24T12:00:00.000Z',
    targetQuestion: 'Como fazer passo a passo: vaso sanitário vazando ou com descarga fraca?',
    terms: ['manutenção preventiva', 'vedação', 'disjuntor', 'quadro de luz', 'sifão', 'registro de água', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'Sabesp: Dicas de economia e detecção de vazamentos internos', url: 'https://www.sabesp.com.br/', publisher: 'Sabesp' },
      { title: 'Deca: Produtos e mecanismos de reposição para bacias e válvulas', url: 'https://www.deca.com.br/', publisher: 'Deca' },
      { title: 'Corpo de Bombeiros: Segurança em ambientes domésticos', url: 'https://www.ba.gov.br/bombeiros/ambientes-domesticos', publisher: 'CBMBA' },
    ],
  },
  {
    num: 12,
    file: 'docs/artigos/012-jatai-mandacaia-ou-urucu.md',
    publishedAt: '2025-01-26T12:00:00.000Z',
    targetQuestion: 'Como fazer passo a passo: jataí, mandaçaia ou uruçu?',
    terms: ['jataí', 'mandaçaia', 'uruçu', 'abelha sem ferrão', 'meliponário', 'caixa racional', 'colônia', 'meliponicultura'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa: Meliponicultura: criação de abelhas sem ferrão', url: 'https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409474/meliponicultura-criacao-de-abelhas-sem-ferrao', publisher: 'Embrapa' },
    ],
  },
  {
    num: 13,
    file: 'docs/artigos/013-nas-caseiro-o-que-e.md',
    publishedAt: '2025-01-29T12:00:00.000Z',
    targetQuestion: 'Vale a pena e como decidir: NAS caseiro?',
    terms: ['NAS', 'homelab', 'self-hosting', 'Docker', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    sources: [
      { title: 'TrueNAS Documentation Hub', url: 'https://www.truenas.com/docs/', publisher: 'iXsystems' },
      { title: 'OpenMediaVault Official Documentation', url: 'https://docs.openmediavault.org/', publisher: 'OpenMediaVault' },
      { title: 'Debian Installation Guide: Minimum Hardware Requirements', url: 'https://www.debian.org/releases/stable/amd64/ch03s04.en.html', publisher: 'Projeto Debian' },
    ],
  },
  {
    num: 14,
    file: 'docs/artigos/014-zigbee-zwave-thread-matter.md',
    publishedAt: '2025-01-31T12:00:00.000Z',
    targetQuestion: 'Vale a pena e como decidir: Zigbee, Z-Wave, Thread e Matter?',
    terms: ['Zigbee', 'Z-Wave', 'Thread', 'Matter', 'Home Assistant', 'automação local', 'coordenador Zigbee', 'casa inteligente sem nuvem'],
    sources: [
      { title: 'Connectivity Standards Alliance: Matter', url: 'https://csa-iot.org/all-solutions/matter/', publisher: 'CSA' },
      { title: 'Thread Group: Overview', url: 'https://www.threadgroup.org/', publisher: 'Thread Group' },
      { title: 'Home Assistant: Zigbee Home Automation (ZHA)', url: 'https://www.home-assistant.io/integrations/zha/', publisher: 'Home Assistant' },
      { title: 'Home Assistant: Z-Wave JS', url: 'https://www.home-assistant.io/integrations/zwave_js/', publisher: 'Home Assistant' },
    ],
  },
]

for (const item of batch) {
  const data = parseMarkdownArticle(item.file, item)
  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    where: { slug: { equals: data.slug } },
    limit: 1,
    overrideAccess: true,
  })
  if (!found.docs[0]) {
    throw new Error(`Artigo #${item.num} não encontrado no Payload: ${data.slug}`)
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
