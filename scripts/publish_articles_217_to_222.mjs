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
    "num": 217,
    "slug": "como-testar-seu-backup-restauracao-simulada-antes-de-precisar-de",
    "file": "docs/artigos/217-como-testar-backup-restauracao-simulada.md",
    "publishedAt": "2026-05-20T12:00:00.000Z",
    "metaTitle": "Como testar seu backup: restauração simulada | PratiGuide",
    "metaDescription": "Aprenda a testar seu backup doméstico com restauração simulada trimestral, checagem de checksums (Restic, Borg, ZFS) e folha de emergência.",
    "targetQuestion": "Como testar um backup doméstico com restauração simulada segura antes de precisar dele de verdade?",
    "terms": [
      "NAS",
      "homelab",
      "backup 3-2-1",
      "Docker",
      "self-hosting"
    ],
    "sources": [
      {
        "title": "Restic Official Documentation: Checking Integrity and Restoring from Backup",
        "url": "https://restic.readthedocs.io/en/stable/045_working_with_repos.html",
        "publisher": "Restic Project"
      },
      {
        "title": "BorgBackup Official Documentation: Verify Data Integrity and Extract Archives",
        "url": "https://borgbackup.readthedocs.io/en/stable/usage/check.html",
        "publisher": "BorgBackup"
      },
      {
        "title": "OpenZFS Documentation: Pool Scrubbing and Data Integrity",
        "url": "https://openzfs.github.io/openzfs-docs/",
        "publisher": "OpenZFS"
      },
      {
        "title": "Proxmox Backup Server: Verification Jobs and Isolated VM Restore",
        "url": "https://pbs.proxmox.com/docs/",
        "publisher": "Proxmox"
      }
    ]
  },
  {
    "num": 218,
    "slug": "erros-que-fazem-a-automacao-falhar-com-visitas-em-casa-e-como-evitar",
    "file": "docs/artigos/218-erros-automacao-falhar-visitas-casa.md",
    "publishedAt": "2026-05-22T12:00:00.000Z",
    "metaTitle": "Erros de automação com visitas e como evitar | PratiGuide",
    "metaDescription": "Evite luzes apagando no banheiro ou alarme disparando com visitas: crie um Modo Visitas no Home Assistant e mantenha interruptores intuitivos.",
    "targetQuestion": "Quais são os erros mais comuns que fazem a automação residencial falhar com visitas em casa e como criar um Modo Visitas no Home Assistant?",
    "terms": [
      "Home Assistant",
      "automação local",
      "Zigbee"
    ],
    "sources": [
      {
        "title": "Home Assistant Documentation: Input Boolean Helper and Automation Conditions",
        "url": "https://www.home-assistant.io/integrations/input_boolean/",
        "publisher": "Home Assistant"
      },
      {
        "title": "Home Assistant Documentation: Presence Detection and Zone Automations",
        "url": "https://www.home-assistant.io/integrations/person/",
        "publisher": "Home Assistant"
      },
      {
        "title": "Zigbee2MQTT Documentation: Decoupled Switch Mode and Local Bindings",
        "url": "https://www.zigbee2mqtt.io/guide/usage/binding.html",
        "publisher": "Zigbee2MQTT"
      },
      {
        "title": "CERT.br: Segurança de Redes Domésticas e Rede Wi-Fi para Visitantes",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      }
    ]
  },
  {
    "num": 219,
    "slug": "conta-de-streaming-jogos-e-redes-sociais-roubo-resale-e-recuperacao",
    "file": "docs/artigos/219-conta-streaming-jogos-redes-roubo-resale-recuperacao.md",
    "publishedAt": "2026-05-24T12:00:00.000Z",
    "metaTitle": "Contas de streaming, jogos e redes: roubo e recuperação",
    "metaDescription": "Entenda como contas de streaming, jogos e redes sociais são roubadas e revendidas, siga o passo a passo de recuperação oficial e blinde seus acessos.",
    "targetQuestion": "Como acontecem o roubo e a revenda de contas de streaming, jogos e redes sociais, e qual é o passo a passo seguro para recuperar e blindar o acesso?",
    "terms": [
      "privacidade",
      "gerenciador de senhas",
      "2FA"
    ],
    "sources": [
      {
        "title": "CERT.br / NIC.br: Cartilha de Segurança para Internet (Contas e Senhas)",
        "url": "https://cartilha.cert.br/",
        "publisher": "CERT.br / NIC.br"
      },
      {
        "title": "Have I Been Pwned: Verificação de Vazamentos de Credenciais",
        "url": "https://haveibeenpwned.com/",
        "publisher": "Have I Been Pwned"
      },
      {
        "title": "Steam Support: Reclaiming a Hijacked or Stolen Steam Account",
        "url": "https://help.steampowered.com/",
        "publisher": "Valve / Steam"
      },
      {
        "title": "Meta Help Center: Recover a Hacked Instagram or Facebook Account",
        "url": "https://www.instagram.com/hacked/",
        "publisher": "Meta"
      }
    ]
  },
  {
    "num": 220,
    "slug": "decifrar-caligrafia-antiga-paleografia-pratica-para-iniciantes",
    "file": "docs/artigos/220-decifrar-caligrafia-antiga-paleografia-iniciantes.md",
    "publishedAt": "2026-05-27T12:00:00.000Z",
    "metaTitle": "Decifrar caligrafia antiga na genealogia | PratiGuide",
    "metaDescription": "Guia prático de paleografia para iniciantes: decifre certidões e livros paroquiais antigos com fórmulas fixas, tabela do escrivão e abreviações.",
    "targetQuestion": "Como decifrar caligrafia antiga em certidões civis e livros paroquiais na pesquisa genealógica sem ser especialista em paleografia?",
    "terms": [
      "árvore genealógica",
      "ancestral",
      "registro civil"
    ],
    "sources": [
      {
        "title": "FamilySearch Wiki: Portuguese Genealogical Word List and Handwriting Guide",
        "url": "https://www.familysearch.org/en/wiki/Portuguese_Genealogical_Word_List",
        "publisher": "FamilySearch"
      },
      {
        "title": "BYU Script Tutorial: Portuguese Paleography and Common Abbreviations",
        "url": "https://script.byu.edu/portuguese-handwriting/introduction",
        "publisher": "Brigham Young University"
      },
      {
        "title": "Arquivo Nacional (Brasil): Glossário e Normas Técnicas para Transcrição de Documentos Manuscritos",
        "url": "https://www.gov.br/arquivonacional/pt-br",
        "publisher": "Arquivo Nacional"
      },
      {
        "title": "Arquivo Público do Estado de São Paulo (APESP): Acervo Digital e Paleografia",
        "url": "https://www.arquivoestado.sp.gov.br/",
        "publisher": "APESP"
      }
    ]
  },
  {
    "num": 221,
    "slug": "guarde-manuais-notas-e-garantias-dossie-da-casa-que-valoriza-o-imovel",
    "file": "docs/artigos/221-guarde-manuais-notas-garantias-dossie-casa.md",
    "publishedAt": "2026-05-29T12:00:00.000Z",
    "metaTitle": "Dossiê da casa: manuais, notas e garantias | PratiGuide",
    "metaDescription": "Monte o dossiê físico e digital da casa com manuais em PDF, notas fiscais, garantias, plantas e códigos de tinta para economizar e valorizar o imóvel.",
    "targetQuestion": "Como organizar manuais, notas fiscais, garantias, plantas e histórico de manutenção em um dossiê da casa que facilita reparos e valoriza o imóvel?",
    "terms": [
      "manutenção preventiva",
      "segurança no reparo",
      "ferramentas básicas"
    ],
    "sources": [
      {
        "title": "Código de Defesa do Consumidor (Lei nº 8.078/1990): Garantias Legal e Contratual",
        "url": "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm",
        "publisher": "Planalto / Brasil"
      },
      {
        "title": "ABNT NBR 5674: Manutenção de Edificações (Requisitos e Histórico de Manutenção)",
        "url": "https://www.abntcatalogo.com.br/",
        "publisher": "ABNT"
      },
      {
        "title": "Receita Federal do Brasil: Benfeitorias em Imóveis no Imposto de Renda",
        "url": "https://www.gov.br/receitafederal/pt-br",
        "publisher": "Receita Federal"
      },
      {
        "title": "Procon-SP: Direitos do Consumidor sobre Notas Fiscais e Garantias de Eletrodomésticos",
        "url": "https://www.procon.sp.gov.br/",
        "publisher": "Procon-SP"
      }
    ]
  },
  {
    "num": 222,
    "slug": "do-hobby-a-renda-mel-enxames-e-turismo-rural-com-regras-e-limites",
    "file": "docs/artigos/222-do-hobby-a-renda-mel-enxames-turismo-rural.md",
    "publishedAt": "2026-05-31T12:00:00.000Z",
    "metaTitle": "Meliponicultura: do hobby à renda com regras | PratiGuide",
    "metaDescription": "Veja como transformar a meliponicultura em renda com mel, enxames e turismo rural respeitando regras ambientais, normas sanitárias e o limite das colônias.",
    "targetQuestion": "Como transformar a meliponicultura de hobby em renda com venda de mel, enxames e turismo rural respeitando legislação ambiental, normas sanitárias e limites biológicos?",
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
        "title": "CONAMA: Resolução nº 496/2020 (Disciplina o Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)",
        "url": "https://conama.mma.gov.br/",
        "publisher": "CONAMA / MMA"
      },
      {
        "title": "Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Produção e Comercialização)",
        "url": "https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf",
        "publisher": "Embrapa"
      },
      {
        "title": "Ministério da Agricultura e Pecuária (MAPA): Selo Arte e Inspeção Sanitária de Produtos Artesanais",
        "url": "https://www.gov.br/agricultura/pt-br",
        "publisher": "MAPA / Brasil"
      },
      {
        "title": "SEBRAE: Boas Práticas de Gestão, Turismo Rural e Agregação de Valor na Meliponicultura",
        "url": "https://sebrae.com.br/",
        "publisher": "SEBRAE"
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
