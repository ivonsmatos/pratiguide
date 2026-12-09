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
    lastFactCheckedAt: '2026-12-09',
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
    num: 205,
    slug: 'recuperando-arquivos-apagados-do-nas-lixeira-snapshot-e-versionamento',
    file: 'docs/artigos/205-recuperando-arquivos-apagados-nas-lixeira-snapshot.md',
    publishedAt: '2026-04-22T12:00:00.000Z',
    metaTitle: 'Recuperar arquivos apagados do NAS | PratiGuide',
    metaDescription: 'Recupere arquivos apagados ou sobrescritos no NAS com Lixeira SMB, snapshots ZFS/Btrfs somente leitura e versionamento de apps sem perder dados.',
    targetQuestion: 'Como configurar Lixeira de Rede SMB, snapshots ZFS/Btrfs e versionamento no NAS doméstico para recuperar arquivos apagados ou sobrescritos rapidamente?',
    terms: ['NAS', 'homelab', 'backup 3-2-1', 'self-hosting'],
    sources: [
      { title: 'TrueNAS Official Documentation: Periodic Snapshot Tasks, Shadow Copies and SMB Recycle Bin', url: 'https://www.truenas.com/docs/scale/scaletutorials/dataprotection/snapshots/', publisher: 'iXsystems / TrueNAS' },
      { title: 'OpenZFS Official Documentation: Snapshots, Rollback and Read-Only Recovery', url: 'https://openzfs.github.io/openzfs-docs/', publisher: 'OpenZFS Project' },
      { title: 'Samba Official Documentation: vfs_recycle and vfs_shadow_copy2 Modules', url: 'https://www.samba.org/samba/docs/current/man-html/vfs_recycle.8.html', publisher: 'Samba Team' },
      { title: 'Synology Knowledge Center: Snapshot Replication and Recycle Bin Retention', url: 'https://kb.synology.com/', publisher: 'Synology' },
    ],
  },
  {
    num: 206,
    slug: 'termostato-e-ventilador-por-temperatura-conforto-sem-ar-ligado-o-dia',
    file: 'docs/artigos/206-termostato-ventilador-temperatura-conforto-sem-ar.md',
    publishedAt: '2026-04-24T12:00:00.000Z',
    metaTitle: 'Termostato e ventilador por temperatura | PratiGuide',
    metaDescription: 'Monte um termostato local no Home Assistant com sensor Zigbee, ventilador e ar-condicionado em dois estágios para reduzir a conta de luz no verão.',
    targetQuestion: 'Como configurar um termostato local no Home Assistant combinando ventilador e ar-condicionado por temperatura, umidade e presença para economizar energia?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'Home Assistant Official Documentation: Generic Thermostat Integration', url: 'https://www.home-assistant.io/integrations/generic_thermostat/', publisher: 'Home Assistant' },
      { title: 'PROCEL / Eletrobras: Guia de Eficiência Energética em Ar-Condicionado e Ventiladores', url: 'https://www.procelinfo.com.br/', publisher: 'PROCEL / Brasil' },
      { title: 'ASHRAE Standard 55: Thermal Environmental Conditions for Human Occupancy', url: 'https://www.ashrae.org/technical-resources/bookstore/standard-55-thermal-environmental-conditions-for-human-occupancy', publisher: 'ASHRAE' },
      { title: 'U.S. Department of Energy: Fans for Cooling and Thermostat Energy Savings', url: 'https://www.energy.gov/energysaver/fans-cooling', publisher: 'U.S. DOE' },
    ],
  },
  {
    num: 207,
    slug: 'deepfake-de-voz-e-video-combine-uma-palavra-codigo-com-sua-familia',
    file: 'docs/artigos/207-deepfake-voz-video-palavra-codigo-familia.md',
    publishedAt: '2026-04-26T12:00:00.000Z',
    metaTitle: 'Deepfake de voz: palavra-código familiar | PratiGuide',
    metaDescription: 'Proteja sua família contra golpes de clonagem de voz e vídeo por IA combinando uma palavra-código secreta e o protocolo de desligar e ligar de volta.',
    targetQuestion: 'Como proteger sua família contra golpes de deepfake de voz e vídeo usando uma palavra-código secreta e o protocolo de verificação em 3 passos?',
    terms: ['privacidade', 'phishing'],
    sources: [
      { title: 'FTC: Scammers Use AI to Enhance Their Family Emergency Schemes', url: 'https://consumer.ftc.gov/consumer-alerts/2023/03/scammers-use-ai-enhance-their-family-emergency-schemes', publisher: 'FTC' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Golpes e Engenharia Social)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'FEBRABAN: Guia de Prevenção a Fraudes com IA e Clonagem de Voz', url: 'https://antifraudes.febraban.org.br/', publisher: 'FEBRABAN' },
      { title: 'FBI / IC3: Malicious Actors Manipulating Photos and Videos Using Generative AI', url: 'https://www.ic3.gov/', publisher: 'FBI / IC3' },
    ],
  },
  {
    num: 208,
    slug: 'historias-de-migracao-interna-retirantes-garimpo-ferrovias-e',
    file: 'docs/artigos/208-historias-migracao-interna-retirantes-garimpo-ferrovias.md',
    publishedAt: '2026-04-29T12:00:00.000Z',
    metaTitle: 'Migração interna na genealogia brasileira | PratiGuide',
    metaDescription: 'Rastreie ancestrais migrantes no Brasil (retirantes, ferrovias, garimpo e fronteira agrícola) usando Hospedaria SP, IBGE, ArPDF e certidões dos filhos.',
    targetQuestion: 'Como pesquisar histórias e documentos de migração interna no Brasil (retirantes, ferrovias, garimpo e fronteira agrícola) na genealogia familiar?',
    terms: ['árvore genealógica', 'ancestral', 'registro civil'],
    sources: [
      { title: 'Museu da Imigração de São Paulo: Acervo Digital (Migrantes Nacionais e Hospedaria)', url: 'https://acervodigital.museudaimigracao.org.br/', publisher: 'Museu da Imigração / SP' },
      { title: 'Arquivo Público do Distrito Federal (ArPDF): Acervo da Construção de Brasília e NOVACAP', url: 'https://www.arpdf.df.gov.br/', publisher: 'ArPDF / GDF' },
      { title: 'IBGE Cidades: Histórico Oficial de Emancipação e Desmembramento dos Municípios', url: 'https://cidades.ibge.gov.br/', publisher: 'IBGE' },
      { title: 'Biblioteca Nacional Digital: Hemeroteca Digital Brasileira', url: 'https://memoria.bn.gov.br/', publisher: 'Fundação Biblioteca Nacional' },
    ],
  },
  {
    num: 209,
    slug: 'quando-nao-fazer-voce-mesmo-gas-quadro-eletrico-estrutura-e-telhado',
    file: 'docs/artigos/209-quando-nao-fazer-voce-mesmo-gas-quadro-estrutura-telhado.md',
    publishedAt: '2026-05-01T12:00:00.000Z',
    metaTitle: 'Quando NÃO fazer você mesmo em casa | PratiGuide',
    metaDescription: 'Saiba os limites claros do faça você mesmo em casa: por que gás encanado, quadro elétrico, paredes estruturais e telhados altos exigem profissional.',
    targetQuestion: 'Em quais reparos domésticos você NÃO deve fazer sozinho (gás, quadro elétrico, estrutura e telhado alto) e qual profissional qualificado chamar?',
    terms: ['segurança no reparo', 'manutenção preventiva', 'ferramentas básicas'],
    sources: [
      { title: 'ABNT NBR 5410: Instalações Elétricas de Baixa Tensão', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 15526: Redes de Distribuição Interna para Gases Combustíveis', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 16280: Reforma em Edificações (Sistema de Gestão de Reformas)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Ministério do Trabalho e Emprego: NR-10 (Eletricidade) e NR-35 (Trabalho em Altura)', url: 'https://www.gov.br/trabalho-e-emprego/pt-br', publisher: 'MTE / Gov.br' },
    ],
  },
  {
    num: 210,
    slug: 'parcerias-com-vizinhos-e-produtores-polinizacao-e-troca-de-enxames',
    file: 'docs/artigos/210-parcerias-vizinhos-produtores-polinizacao-troca-enxames.md',
    publishedAt: '2026-05-03T12:00:00.000Z',
    metaTitle: 'Parcerias na meliponicultura e polinização | PratiGuide',
    metaDescription: 'Firme parcerias seguras de polinização com vizinhos e produtores orgânicos e troque enxames na região para renovar genética seguindo a CONAMA 496/2020.',
    targetQuestion: 'Como firmar parcerias seguras de polinização com vizinhos e produtores rurais e fazer troca ética de enxames para renovar a genética do meliponário?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa: Polinização Agrícola com Abelhas Nativas Sem Ferrão', url: 'https://www.embrapa.br/busca-de-publicacoes', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e Manejo Sustentáveis de Abelhas-Nativas-sem-Ferrão)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'A.B.E.L.H.A.: Polinização, Produtividade Agrícola e Parcerias com Produtores', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'BPBES / REBIPP: Relatório Temático sobre Polinização e Produção de Alimentos no Brasil', url: 'https://www.bpbes.net.br/', publisher: 'BPBES / REBIPP' },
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
