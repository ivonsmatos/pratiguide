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
    lastFactCheckedAt: '2026-12-14',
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
    "num": 235,
    "slug": "git-em-casa-wiki-pessoal-e-bookmarks-servicos-leves-que-valem-o",
    "file": "docs/artigos/235-git-casa-wiki-pessoal-bookmarks-leves.md",
    "publishedAt": "2026-07-01T12:00:00.000Z",
    "metaTitle": "Git em casa, wiki pessoal e bookmarks | PratiGuide",
    "metaDescription": "Suba serviços leves em Docker no homelab: Forgejo para Git privado, wiki pessoal (BookStack) e Linkding para bookmarks com cópia local.",
    "targetQuestion": "Quais serviços leves de Git privado, wiki pessoal e gerenciador de bookmarks valem a pena hospedar em Docker no homelab doméstico?",
    "terms": [
      "homelab",
      "Docker",
      "backup 3-2-1",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Forgejo Official Documentation: Self-Hosted Lightweight Git Forge",
        "url": "https://forgejo.org/docs/latest/",
        "publisher": "Forgejo Project"
      },
      {
        "title": "BookStack Official Documentation: Self-Hosted Personal Wiki",
        "url": "https://www.bookstackapp.com/docs/",
        "publisher": "BookStack"
      },
      {
        "title": "Linkding Official Repository: Self-Hosted Bookmark Manager with Snapshots",
        "url": "https://github.com/sissbruecker/linkding",
        "publisher": "Linkding / GitHub"
      }
    ]
  },
  {
    "num": 236,
    "slug": "consumo-fantasma-desligue-stand-by-automaticamente-e-meca-a-economia",
    "file": "docs/artigos/236-consumo-fantasma-desligue-stand-by-meca-economia.md",
    "publishedAt": "2026-07-03T12:00:00.000Z",
    "metaTitle": "Consumo fantasma: corte stand-by local | PratiGuide",
    "metaDescription": "Meça o consumo fantasma com tomadas inteligentes no Home Assistant, desligue blocos seguros em stand-by e calcule a economia real em kWh.",
    "targetQuestion": "Como medir o consumo fantasma (stand-by) em casa com tomadas inteligentes no Home Assistant e automatizar o desligamento seguro de blocos ociosos?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Home Energy Management Dashboard",
        "url": "https://www.home-assistant.io/docs/energy/",
        "publisher": "Home Assistant"
      },
      {
        "title": "PROCEL / Eletrobras: Eficiência Energética Residencial e Consumo em Stand-by",
        "url": "https://www.procelinfo.com.br/",
        "publisher": "PROCEL"
      },
      {
        "title": "Lawrence Berkeley National Laboratory: Standby Power Summary Table",
        "url": "https://standby.lbl.gov/",
        "publisher": "Berkeley Lab"
      }
    ]
  },
  {
    "num": 237,
    "slug": "mensagens-que-se-apagam-quando-usar-e-o-que-elas-nao-protegem",
    "file": "docs/artigos/237-mensagens-se-apagam-quando-usar-nao-protegem.md",
    "publishedAt": "2026-07-05T12:00:00.000Z",
    "metaTitle": "Mensagens que se apagam: guia prático | PratiGuide",
    "metaDescription": "Entenda quando usar mensagens temporárias no WhatsApp, Signal e Telegram, o que elas realmente protegem e o que nunca conseguem bloquear.",
    "targetQuestion": "Quando vale a pena usar mensagens que se apagam (temporárias e visualização única) no WhatsApp, Signal e Telegram, e quais são seus limites reais de privacidade?",
    "terms": [
      "privacidade"
    ],
    "sources": [
      {
        "title": "WhatsApp Help Center: About Disappearing Messages and Encrypted Backups",
        "url": "https://faq.whatsapp.com/673193694148537",
        "publisher": "WhatsApp / Meta"
      },
      {
        "title": "Signal Support: Set and Manage Disappearing Messages",
        "url": "https://support.signal.org/hc/en-us/articles/360007320771-Set-and-manage-disappearing-messages",
        "publisher": "Signal Foundation"
      },
      {
        "title": "EFF Surveillance Self-Defense: Communicating with Others Safely",
        "url": "https://ssd.eff.org/",
        "publisher": "Electronic Frontier Foundation"
      }
    ]
  },
  {
    "num": 238,
    "slug": "passaporte-visto-e-naturalizacao-quando-o-ancestral-virou-brasileiro",
    "file": "docs/artigos/238-passaporte-visto-naturalizacao-ancestral-brasileiro.md",
    "publishedAt": "2026-07-08T12:00:00.000Z",
    "metaTitle": "Passaporte, visto e naturalização | PratiGuide",
    "metaDescription": "Descubra se seu ancestral imigrante se naturalizou brasileiro usando CNN, Diário Oficial, Registro de Estrangeiros (RNE) e passaportes.",
    "targetQuestion": "Como descobrir se um ancestral imigrante se naturalizou brasileiro e onde encontrar passaportes, vistos, RNE (Modelo 19) e a Certidão Negativa de Naturalização (CNN)?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "Ministério da Justiça e Segurança Pública (Brasil): Portal e-Certidão (CNN / CPN)",
        "url": "https://www.gov.br/mj/pt-br/assuntos/seus-direitos/migracoes/naturalizacao",
        "publisher": "MJSP / Gov.br"
      },
      {
        "title": "Arquivo Nacional (Brasil): SIAN e Acervo de Registro de Estrangeiros e Naturalizações",
        "url": "https://www.gov.br/arquivonacional/pt-br",
        "publisher": "Arquivo Nacional"
      },
      {
        "title": "FamilySearch: Coleção Brasil, Cartões de Imigração (1900–1965)",
        "url": "https://www.familysearch.org/en/wiki/Brazil_Emigration_and_Immigration",
        "publisher": "FamilySearch"
      }
    ]
  },
  {
    "num": 239,
    "slug": "cozinha-funcional-com-reparos-simples-gaveta-dobradica-sifao-e",
    "file": "docs/artigos/239-cozinha-funcional-reparos-simples-gaveta-dobradica-sifao.md",
    "publishedAt": "2026-07-10T12:00:00.000Z",
    "metaTitle": "Cozinha funcional com reparos simples | PratiGuide",
    "metaDescription": "Resolva os 4 reparos mais úteis da cozinha em uma manhã: alinhar dobradiças, destravar gavetas, limpar/vedar sifão e refazer o silicone.",
    "targetQuestion": "Como deixar a cozinha funcional com reparos simples em casa ajustando dobradiças de armário, corrediças de gaveta, sifão da pia e vedação com silicone?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "ABNT NBR 8160: Sistemas Prediais de Esgoto Sanitário (Desconector e Fecho Hídrico)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Blum / FGVTN: Manuais Técnicos de Regulagem de Dobradiças Caneco e Corrediças Telescópicas",
        "url": "https://www.fgvtn.com.br/",
        "publisher": "FGVTN"
      },
      {
        "title": "Tigre / Astra: Guias de Instalação e Manutenção de Sifões e Engates Flexíveis",
        "url": "https://www.tigre.com.br/",
        "publisher": "Tigre"
      }
    ]
  },
  {
    "num": 240,
    "slug": "projeto-final-monte-seu-primeiro-meliponario-completo-em-30-dias",
    "file": "docs/artigos/240-projeto-final-monte-primeiro-meliponario-30-dias.md",
    "publishedAt": "2026-07-12T12:00:00.000Z",
    "metaTitle": "Projeto final: meliponário em 30 dias | PratiGuide",
    "metaDescription": "Roteiro completo de 4 semanas para montar seu primeiro meliponário em casa: espécie nativa, legislação, suportes, instalação e adaptação.",
    "targetQuestion": "Qual é o passo a passo completo em 30 dias para montar o primeiro meliponário de abelhas sem ferrão em casa com segurança, legalidade e sucesso?",
    "terms": [
      "meliponicultura",
      "abelha sem ferrão",
      "colônia",
      "meliponário",
      "jataí",
      "mandaçaia"
    ],
    "sources": [
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Implantação do Meliponário)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "CONAMA: Resolução nº 496/2020 (Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)",
        "url": "https://conama.mma.gov.br/",
        "publisher": "CONAMA / MMA"
      },
      {
        "title": "A.B.E.L.H.A.: Manual de Boas Práticas para Iniciantes na Criação de Abelhas Nativas",
        "url": "https://abelha.org.br/",
        "publisher": "A.B.E.L.H.A."
      }
    ]
  }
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
