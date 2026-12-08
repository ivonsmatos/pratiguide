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
    num: 145,
    slug: 'raspberry-pi-como-servidor-o-que-ele-aguenta-e-o-que-ele-nao-aguenta',
    file: 'docs/artigos/145-raspberry-pi-como-servidor-o-que-aguenta.md',
    publishedAt: '2025-12-03T12:00:00.000Z',
    metaTitle: 'Raspberry Pi como servidor: limites reais | PratiGuide',
    metaDescription: 'Veja o que um Raspberry Pi 4 ou 5 aguenta no homelab (Pi-hole, VPN, Home Assistant, Vaultwarden), onde ele engasga e se compensa frente a um mini PC usado.',
    targetQuestion: 'O que um Raspberry Pi aguenta rodar como servidor caseiro 24/7 e quando vale mais a pena escolher um mini PC?',
    terms: ['homelab', 'servidor caseiro', 'Docker', 'self-hosting', 'NAS', 'backup 3-2-1', 'Home Assistant'],
    sources: [
      { title: 'Raspberry Pi Documentation: Hardware and Power Supply Specifications', url: 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html', publisher: 'Raspberry Pi Ltd' },
      { title: 'Raspberry Pi Documentation: USB and NVMe Mass Storage Boot', url: 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#usb-mass-storage-boot', publisher: 'Raspberry Pi Ltd' },
      { title: 'Jellyfin Documentation: Hardware Acceleration and Platform Support', url: 'https://jellyfin.org/docs/general/administration/hardware-acceleration/', publisher: 'Jellyfin Project' },
      { title: 'Home Assistant Documentation: Installation on Raspberry Pi', url: 'https://www.home-assistant.io/installation/raspberrypi', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 146,
    slug: 'atualizar-o-home-assistant-sem-medo-backup-changelog-e-janela-de',
    file: 'docs/artigos/146-atualizar-home-assistant-sem-medo-backup-changelog.md',
    publishedAt: '2025-12-05T12:00:00.000Z',
    metaTitle: 'Atualizar o Home Assistant sem medo | PratiGuide',
    metaDescription: 'Método prático para atualizar Home Assistant OS, Core, Add-ons e HACS sem quebrar a casa: regra da versão .2/.3, leitura rápida do changelog e rollback.',
    targetQuestion: 'Como atualizar o Home Assistant sem quebrar automações usando backup, leitura de changelog e plano de rollback?',
    terms: ['Home Assistant', 'automação local', 'backup', 'Zigbee', 'Proxmox VE'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Rotina segura de atualização do Home Assistant em 5 passos',
      items: [
        { title: 'Passo 1: Aguardar a versão .2 ou .3 e conferir Reparos', description: 'Evite instalar o lançamento .0 no primeiro dia e revise avisos em Configurações -> Sistema -> Reparos.' },
        { title: 'Passo 2: Buscar suas integrações em Backward-incompatible changes', description: 'Use Ctrl+F no changelog procurando Zigbee, MQTT, ESPHome, Template e marcas da sua casa.' },
        { title: 'Passo 3: Garantir backup externo ou snapshot no Proxmox', description: 'Nunca atualize sem uma cópia fora da máquina ou ponto de retorno instantâneo da VM.' },
        { title: 'Passo 4: Atualizar por camadas (Add-ons -> HACS -> Core -> HAOS)', description: 'Subir uma camada por vez facilita identificar e reverter qualquer incompatibilidade.' },
        { title: 'Passo 5: Testar logs e automações críticas por 5 minutos', description: 'Se algo falhar, reverta via ha core update --version ou restauração do snapshot.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Documentation: Updating Home Assistant', url: 'https://www.home-assistant.io/common-tasks/os/#updating-home-assistant', publisher: 'Home Assistant' },
      { title: 'Home Assistant Documentation: Common Tasks and CLI Commands', url: 'https://www.home-assistant.io/common-tasks/os/#home-assistant-via-the-command-line', publisher: 'Home Assistant' },
      { title: 'Home Assistant Blog: Release Notes and Backward-Incompatible Changes', url: 'https://www.home-assistant.io/blog/categories/release-notes/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 147,
    slug: 'como-criar-uma-senha-forte-que-voce-realmente-consegue-lembrar',
    file: 'docs/artigos/147-criar-senha-forte-que-voce-consegue-lembrar.md',
    publishedAt: '2025-12-07T12:00:00.000Z',
    metaTitle: 'Senha forte fácil de lembrar (Diceware) | PratiGuide',
    metaDescription: 'Aprenda a criar frases-senha (passphrases) fortes e fáceis de memorizar com o método Diceware, recomendações do NIST SP 800-63B e folha de emergência.',
    targetQuestion: 'Como criar uma senha forte, resistente a ataques modernos e fácil de memorizar sem cair em padrões previsíveis?',
    terms: ['gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'privacidade', 'phishing'],
    sources: [
      { title: 'NIST SP 800-63B: Digital Identity Guidelines (Authentication)', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html', publisher: 'NIST' },
      { title: 'EFF: Deep Dive on Diceware and Passphrases', url: 'https://www.eff.org/dice', publisher: 'Electronic Frontier Foundation' },
      { title: 'CERT.br: Cartilha de Segurança para Internet (Senhas)', url: 'https://cartilha.cert.br/livro/cartilha-seguranca-internet.pdf', publisher: 'CERT.br / NIC.br' },
      { title: 'NCSC: Using Three Random Words for Passwords', url: 'https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/three-random-words', publisher: 'UK NCSC' },
    ],
  },
  {
    num: 148,
    slug: 'monte-um-livro-da-familia-simples-texto-fotos-e-arvore-para-imprimir',
    file: 'docs/artigos/148-livro-da-familia-simples-texto-fotos-arvore-imprimir.md',
    publishedAt: '2025-12-10T12:00:00.000Z',
    metaTitle: 'Monte um livro da família para imprimir | PratiGuide',
    metaDescription: 'Passo a passo para criar e imprimir um livro da família simples com histórias, fotos em 300 DPI e árvore genealógica usando ferramentas grátis e gráfica sob demanda.',
    targetQuestion: 'Como montar, diagramar e imprimir um livro da família simples com texto, fotos antigas e árvore genealógica sem gastar muito?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'backup'],
    sources: [
      { title: 'FamilySearch Research Wiki: Write a Family History', url: 'https://www.familysearch.org/en/wiki/Write_a_Family_History', publisher: 'FamilySearch' },
      { title: 'CONARQ / Arquivo Nacional: Recomendações para Digitalização', url: 'https://www.gov.br/conarq/pt-br', publisher: 'Arquivo Nacional' },
      { title: 'LibreOffice Writer Guide: Exporting to PDF for Print', url: 'https://books.libreoffice.org/en/WG24/WG24.html', publisher: 'The Document Foundation' },
      { title: 'Fundação Biblioteca Nacional: Perguntas sobre ISBN', url: 'https://www.gov.br/bn/pt-br', publisher: 'Biblioteca Nacional' },
    ],
  },
  {
    num: 149,
    slug: 'montar-e-desmontar-moveis-sem-espanar-parafuso-nem-rachar-a-madeira',
    file: 'docs/artigos/149-montar-desmontar-moveis-sem-espanar-parafuso-nem-rachar-a-madeira.md',
    publishedAt: '2025-12-12T12:00:00.000Z',
    metaTitle: 'Montar e desmontar móveis sem danificar | PratiGuide',
    metaDescription: 'Evite parafusos espanados e chapas de MDP/MDF rachadas: ponteira PH2 vs PZ2, ajuste de torque, esquadro, desmontagem de Minifix e reparo de furos frouxos.',
    targetQuestion: 'Como montar e desmontar móveis de MDP, MDF ou madeira sem espanar parafusos nem rachar as chapas?',
    terms: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo'],
    sources: [
      { title: 'ABNT NBR 14810: Painéis de Partículas de Média Densidade (MDP)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'IBÁ: Guia Técnico sobre Painéis de Madeira MDP e MDF', url: 'https://iba.org/', publisher: 'Indústria Brasileira de Árvores' },
      { title: 'Bosch Brasil: Ajuste de Torque e Pontas Phillips vs. Pozidriv', url: 'https://www.bosch-professional.com/br/pt/', publisher: 'Bosch' },
      { title: 'Hettich Technical Information: Concealed Hinges and Cam Fittings', url: 'https://web.hettich.com/', publisher: 'Hettich' },
    ],
  },
  {
    num: 150,
    slug: 'polinizacao-na-horta-e-no-pomar-abelhas-nativas-trabalhando-por-voce',
    file: 'docs/artigos/150-polinizacao-horta-pomar-abelhas-nativas.md',
    publishedAt: '2025-12-14T12:00:00.000Z',
    metaTitle: 'Polinização na horta com abelhas nativas | PratiGuide',
    metaDescription: 'Descubra quais abelhas sem ferrão (jataí, mandaçaia, uruçu) polinizam melhor horta e pomar, como posicionar caixas, criar pasto contínuo e evitar venenos.',
    targetQuestion: 'Como usar abelhas nativas sem ferrão para aumentar a polinização e a produção de frutos na horta e no pomar doméstico?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa Meio Ambiente: Polinização por Abelhas sem Ferrão', url: 'https://www.embrapa.br/busca-de-publicacoes', publisher: 'Embrapa' },
      { title: 'FAO: Pollinators Vital to Our Food Supply', url: 'https://www.fao.org/pollination/en/', publisher: 'FAO / ONU' },
      { title: 'A.B.E.L.H.A.: Abelhas Nativas e Polinização Agrícola', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'CONAMA: Resolução nº 496/2020 sobre Meliponicultura', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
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
