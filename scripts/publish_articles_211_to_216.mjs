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
    num: 211,
    slug: 'foto-e-video-da-familia-no-nas-fluxo-de-backup-automatico-do-celular',
    file: 'docs/artigos/211-foto-video-familia-nas-backup-automatico-celular.md',
    publishedAt: '2026-05-06T12:00:00.000Z',
    metaTitle: 'Foto e vídeo no NAS: backup do celular | PratiGuide',
    metaDescription: 'Configure backup automático de fotos e vídeos do celular Android e iPhone direto no NAS com Immich, pastas Ano/Mês, snapshots ZFS e regra 3-2-1.',
    targetQuestion: 'Como configurar um fluxo automático de backup de fotos e vídeos do celular Android e iPhone para o NAS doméstico sem mensalidade de nuvem?',
    terms: ['NAS', 'homelab', 'Docker', 'backup 3-2-1', 'self-hosting'],
    sources: [
      { title: 'Immich Official Documentation: Mobile App Backup and Storage Template', url: 'https://immich.app/docs/features/mobile-app/', publisher: 'Immich Project' },
      { title: 'immich-go: Official CLI Tool for Importing Google Takeout Archives', url: 'https://github.com/simulot/immich-go', publisher: 'immich-go Project' },
      { title: 'PhotoSync Official Documentation: Automated SMB/SFTP/NAS Transfer', url: 'https://www.photosync-app.com/support', publisher: 'touchbyte / PhotoSync' },
      { title: 'TrueNAS / OpenZFS Documentation: Datasets and Periodic Snapshots', url: 'https://www.truenas.com/docs/', publisher: 'iXsystems / TrueNAS' },
    ],
  },
  {
    num: 212,
    slug: 'automacao-do-escritorio-em-casa-luz-presenca-e-foco-sem-distracoes',
    file: 'docs/artigos/212-automacao-escritorio-casa-luz-presenca-foco.md',
    publishedAt: '2026-05-08T12:00:00.000Z',
    metaTitle: 'Automação do escritório em casa (local) | PratiGuide',
    metaDescription: 'Automatize seu home office no Home Assistant com presença mmWave, luz de trabalho e vídeo, sinalizador Em Reunião, alerta de CO2 e botão de foco.',
    targetQuestion: 'Como automatizar o escritório em casa (home office) localmente no Home Assistant com sensor mmWave, iluminação de foco e sinalizador de reunião?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'Home Assistant Official Documentation: Companion App Sensors and Automations', url: 'https://companion.home-assistant.io/docs/core/sensors/', publisher: 'Home Assistant' },
      { title: 'HASS.Agent Project: Open-Source Windows Integration for Home Assistant', url: 'https://hassagent.readthedocs.io/', publisher: 'HASS.Agent' },
      { title: 'Harvard T.H. Chan School of Public Health: Indoor CO2 and Cognitive Function', url: 'https://www.hsph.harvard.edu/', publisher: 'Harvard' },
      { title: 'Zigbee2MQTT Supported Devices: mmWave Presence Sensors and Buttons', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 213,
    slug: 'seguranca-em-viagens-chip-roaming-hotel-e-documentos-na-nuvem',
    file: 'docs/artigos/213-seguranca-viagens-chip-roaming-hotel-documentos-nuvem.md',
    publishedAt: '2026-05-10T12:00:00.000Z',
    metaTitle: 'Segurança digital em viagens e hotéis | PratiGuide',
    metaDescription: 'Prepare seu celular e notebook antes de viajar: eSIM mantendo SMS do Brasil, 2FA sem SMS, Wi-Fi de hotel seguro, documentos criptografados e bloqueio.',
    targetQuestion: 'Como proteger celular, chip, roaming, Wi-Fi de hotel e cópias de documentos na nuvem antes e durante viagens nacionais e internacionais?',
    terms: ['privacidade', 'gerenciador de senhas', 'backup 3-2-1'],
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Viagens e Redes Públicas)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'FCC: Juice Jacking and Public USB Charging Safety Tips', url: 'https://www.fcc.gov/juice-jacking-tips-to-avoid-it', publisher: 'FCC' },
      { title: 'CISA: Cybersecurity While Traveling (Devices, Wi-Fi and Account Protection)', url: 'https://www.cisa.gov/resources-tools/resources/cybersecurity-while-traveling', publisher: 'CISA' },
      { title: 'Ministério das Relações Exteriores: Portal Consular e Perda de Passaporte', url: 'https://www.gov.br/mre/pt-br/assuntos/portal-consular', publisher: 'Itamaraty / Gov.br' },
    ],
  },
  {
    num: 214,
    slug: 'registros-escolares-eleitorais-e-trabalhistas-como-fontes-esquecidas',
    file: 'docs/artigos/214-registros-escolares-eleitorais-trabalhistas-fontes.md',
    publishedAt: '2026-05-13T12:00:00.000Z',
    metaTitle: 'Registros escolares, eleitorais e CTPS | PratiGuide',
    metaDescription: 'Use fontes esquecidas na genealogia brasileira: livros de grupos escolares, listas de eleitores, CTPS antiga e arquivos de ferrovias e TRTs.',
    targetQuestion: 'Como encontrar e usar registros escolares antigos, listas eleitorais e documentos trabalhistas (CTPS, ferrovias, TRTs) na pesquisa genealógica?',
    terms: ['árvore genealógica', 'ancestral', 'registro civil', 'homônimo'],
    sources: [
      { title: 'Biblioteca Nacional Digital: Hemeroteca Digital Brasileira', url: 'https://memoria.bn.gov.br/', publisher: 'Fundação Biblioteca Nacional' },
      { title: 'Arquivo Público do Estado de São Paulo (APESP): Acervos Escolares e Ferroviários', url: 'https://www.arquivoestado.sp.gov.br/', publisher: 'APESP' },
      { title: 'Arquivo Nacional (Brasil): SIAN (Sistema de Informações do Arquivo Nacional)', url: 'https://www.gov.br/arquivonacional/pt-br', publisher: 'Arquivo Nacional' },
      { title: 'Tribunal Superior Eleitoral (TSE): Centro de Memória e História Eleitoral', url: 'https://www.tse.jus.br/', publisher: 'TSE / Justiça Eleitoral' },
    ],
  },
  {
    num: 215,
    slug: 'orcamento-de-reparo-como-comparar-propostas-e-fugir-do-preco-fechado',
    file: 'docs/artigos/215-orcamento-reparo-comparar-propostas-preco-fechado.md',
    publishedAt: '2026-05-15T12:00:00.000Z',
    metaTitle: 'Orçamento de reparo: compare propostas | PratiGuide',
    metaDescription: 'Compare 3 orçamentos de reparo doméstico de forma justa: fuja do preço fechado vago, separe mão de obra de material, pague por marcos e exija 90 dias.',
    targetQuestion: 'Como pedir e comparar orçamentos de reparos domésticos de forma justa fugindo do preço fechado vago e garantindo qualidade e garantia legal?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'ferramentas básicas'],
    sources: [
      { title: 'Código de Defesa do Consumidor (Lei nº 8.078/1990, Art. 26 e Art. 40)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm', publisher: 'Planalto / Brasil' },
      { title: 'Procon-SP / Senacon: Contratação de Serviços de Reforma e Manutenção', url: 'https://www.procon.sp.gov.br/', publisher: 'Procon-SP' },
      { title: 'ABNT NBR 16280: Reforma em Edificações (Planejamento e Escopo)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'SINAPI / Caixa Econômica Federal: Referências Oficiais de Custos da Construção', url: 'https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/', publisher: 'Caixa / IBGE' },
    ],
  },
  {
    num: 216,
    slug: 'custo-real-do-primeiro-ano-de-meliponicultura-item-por-item',
    file: 'docs/artigos/216-custo-real-primeiro-ano-meliponicultura-item-por-item.md',
    publishedAt: '2026-05-17T12:00:00.000Z',
    metaTitle: 'Custo real do 1º ano de meliponicultura | PratiGuide',
    metaDescription: 'Veja o custo real do primeiro ano na meliponicultura item por item: matrizes nativas, caixas de 2 a 3 cm, suportes, kit básico e onde economizar.',
    targetQuestion: 'Quanto custa na prática o primeiro ano de meliponicultura item por item, onde vale investir melhor e onde dá para economizar sem prejudicar as abelhas?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Planejamento e Custos)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'SEBRAE: Como Montar um Meliponário e Estrutura Inicial de Custos', url: 'https://sebrae.com.br/', publisher: 'SEBRAE' },
      { title: 'A.B.E.L.H.A.: Guia Prático para Iniciantes na Meliponicultura Responsável', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
