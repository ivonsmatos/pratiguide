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

function parseMarkdownArticle(filePath, config) {
  const raw = readFileSync(filePath, 'utf8')
  if (raw.includes('—')) {
    throw new Error(`Em-dash proibido encontrado em ${filePath}`)
  }

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : config.title

  const directMatch = raw.match(/\*\*Resposta direta:\*\*\s*(.+)$/m)
  const directAnswer = directMatch ? directMatch[1].trim() : ''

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

  const takeawaysRaw = sections.get('O essencial em quatro pontos') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw = sections.get('Perguntas frequentes') || ''
  const faqItems = []
  for (const block of faqRaw.split(/\r?\n###\s+/).filter(Boolean)) {
    const cleaned = block.replace(/^###\s+/, '')
    const nl = cleaned.indexOf('\n')
    if (nl === -1) continue
    const question = cleaned.slice(0, nl).trim()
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
    'O essencial em quatro pontos',
    'Perguntas frequentes',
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
          const headers = rows[0]
          const listItems = rows.slice(1).map((r) =>
            r
              .map((val, idx) => (idx === 0 ? `**${val}**` : `${headers[idx]}: ${val}`))
              .join(' | '),
          )
          currentNodes.push(listNode(listItems, false))
        }
        continue
      }
      if (line.startsWith('- ')) {
        const items = []
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          items.push(lines[i].trim().replace(/^- (?:\[[ xX]\]\s+)?/, ''))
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
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !lines[i].trim().startsWith('- ') &&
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

  const nextStepBody = (sections.get('Próximo passo') || '').trim()
  if (nextStepBody) {
    contentBlocks.push({
      blockType: 'richText',
      body: richText([heading('Próximo passo', 'h2'), paragraph(nextStepBody)]),
    })
  }

  const wordCount = raw.split(/\s+/).filter(Boolean).length
  if (wordCount < 1100) {
    throw new Error(`Artigo #${config.num} curto demais (${wordCount} palavras)`)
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
    num: 79,
    slug: 'quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real',
    file: 'docs/artigos/079-quanto-custa-homelab-ligado-24h.md',
    publishedAt: '2025-07-02T12:00:00.000Z',
    metaTitle: 'Quanto custa um homelab 24h na luz | PratiGuide',
    metaDescription: 'Calcule quanto custa manter um homelab ligado 24 horas no Brasil, compare mini PC, NAS e desktop antigo e aprenda a medir o consumo real em 7 dias.',
    targetQuestion: 'Quanto custa manter um homelab ligado 24 horas na conta de luz no Brasil e como medir o consumo real?',
    terms: ['homelab', 'servidor caseiro', 'NAS', 'self-hosting', 'RAID', 'Docker', 'backup 3-2-1', 'rede local'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como medir e reduzir o consumo do seu homelab em 5 passos',
      items: [
        { title: 'Passo 1: Calcular o preço real do kWh na sua conta de luz', description: 'Divida o valor pago (sem taxa fixa de iluminação pública) pelo total de kWh da fatura.' },
        { title: 'Passo 2: Ligar o servidor em wattímetro ou tomada local com medição', description: 'Meça direto na tomada para contabilizar perdas da fonte, placa-mãe e discos.' },
        { title: 'Passo 3: Acumular leitura por 7 dias contínuos de uso normal', description: 'Projete para 30 dias multiplicando a média diária de kWh por 30 e pela sua tarifa real.' },
        { title: 'Passo 4: Otimizar C-States na BIOS, powertop e remover GPU ociosa', description: 'Ajustes gratuitos de energia e consolidação de HDs cortam até 45% do consumo em repouso.' },
        { title: 'Passo 5: Comparar com assinaturas substituídas (nuvem, fotos, cofre)', description: 'Um mini PC de 10 W a 15 W custa menos de R$ 15/mês e substitui múltiplos serviços pagos.' },
      ],
    },
    sources: [
      { title: 'ANEEL: Tarifas Residenciais e Bandeiras Tarifárias no Brasil', url: 'https://www.gov.br/aneel/', publisher: 'ANEEL' },
      { title: 'Linux Kernel Documentation: CPU Frequency Scaling and PowerTop Management', url: 'https://www.kernel.org/doc/html/latest/admin-guide/pm/', publisher: 'Kernel.org' },
      { title: 'Procel / Eletrobras: Cálculo de Consumo Elétrico Residencial (kWh)', url: 'https://www.procelinfo.com.br/', publisher: 'Procel' },
    ],
  },
  {
    num: 80,
    slug: 'aquario-automatizado-localmente-luz-co2-temperatura-e-alertas',
    file: 'docs/artigos/080-aquario-automatizado-localmente.md',
    publishedAt: '2025-07-04T12:00:00.000Z',
    metaTitle: 'Aquário automatizado sem nuvem | PratiGuide',
    metaDescription: 'Automatize iluminação, CO2, temperatura com corte de segurança DS18B20 e monitoramento do filtro no Home Assistant 100% local, sem nuvem.',
    targetQuestion: 'Como automatizar luz, CO2, temperatura e alertas de um aquário localmente no Home Assistant?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'Zigbee', 'sensor', 'MQTT', 'Matter', 'Thread'],
    sources: [
      { title: 'Home Assistant Official Documentation: Automations and Alerts', url: 'https://www.home-assistant.io/integrations/alert/', publisher: 'Home Assistant' },
      { title: 'ESPHome Official Documentation: Dallas DS18B20 Temperature Sensor and Thermostat', url: 'https://esphome.io/components/sensor/dallas_temp.html', publisher: 'ESPHome' },
      { title: 'ABNT NBR 5410: Proteção com Dispositivo DR em Circuitos Próximos a Água', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 81,
    slug: 'golpes-em-marketplaces-venda-compra-e-o-falso-intermediario',
    file: 'docs/artigos/081-golpes-em-marketplaces.md',
    publishedAt: '2025-07-06T12:00:00.000Z',
    metaTitle: 'Golpes em marketplaces: como evitar | PratiGuide',
    metaDescription: 'Reconheça e bloqueie golpes na OLX, Mercado Livre e Facebook Marketplace: falso intermediário, e-mail falso de venda, taxa de liberação e Pix agendado.',
    targetQuestion: 'Quais são os principais golpes em marketplaces no Brasil e como evitar o falso intermediário?',
    terms: ['golpe do Pix', 'phishing', 'privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'backup', 'VPN'],
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Classificados e E-commerce)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Banco Central do Brasil: Segurança no Pix e Mecanismo Especial de Devolução (MED)', url: 'https://www.bcb.gov.br/', publisher: 'Banco Central do Brasil' },
      { title: 'Anatel: Consulta de Impedimento de Aparelhos Celulares (Celular Legal)', url: 'https://www.gov.br/anatel/pt-br/assuntos/celular-legal', publisher: 'Anatel' },
    ],
  },
  {
    num: 82,
    slug: 'organizar-o-arquivo-da-familia-nomes-de-arquivo-pastas-e-backup',
    file: 'docs/artigos/082-organizar-arquivo-da-familia.md',
    publishedAt: '2025-07-09T12:00:00.000Z',
    metaTitle: 'Organizar o arquivo digital familiar | PratiGuide',
    metaDescription: 'Organize fotos antigas, certidões e entrevistas da família com pastas rasas, nomes AAAA-MM-DD sem acentos, metadados e backup 3-2-1 durável.',
    targetQuestion: 'Qual o melhor padrão de pastas, nomes de arquivo e backup para organizar o arquivo digital da família?',
    terms: ['árvore genealógica', 'ancestral', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'FamilySearch', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Organização durável do arquivo familiar em 5 passos',
      items: [
        { title: 'Passo 1: Montar estrutura rasa de pastas (máximo 3 níveis)', description: 'Separe Árvore/Notas, Certidões, Fotos (Mestres vs. Editadas) e Entrevistas.' },
        { title: 'Passo 2: Padronizar nomes com AAAA-MM-DD sem acentos nem espaços', description: 'Use cAAAA para datas estimadas e sufixos _frente e _verso para manter pares juntos.' },
        { title: 'Passo 3: Criar arquivo LEIA-ME.txt e gravar metadados IPTC/EXIF', description: 'Registre histórias e fontes em formatos abertos que funcionam em qualquer sistema.' },
        { title: 'Passo 4: Separar mestres sem perda (TIFF/PNG/GEDCOM) das cópias JPEG', description: 'Nunca sobrescreva o arquivo mestre ao restaurar ou recortar uma foto.' },
        { title: 'Passo 5: Aplicar backup 3-2-1 e compartilhar leitura com um parente', description: 'Combine PC/NAS, HD externo desconectado e cópia fora de casa com revisão semestral.' },
      ],
    },
    sources: [
      { title: 'Library of Congress: Personal Digital Archiving Guidelines', url: 'https://www.loc.gov/preservation/digital/', publisher: 'Library of Congress' },
      { title: 'Arquivo Nacional (Brasil): Boas Práticas de Preservação de Acervos Digitais', url: 'https://www.gov.br/arquivonacional/', publisher: 'Arquivo Nacional' },
      { title: 'FamilySearch Research Wiki: Organizing Your Genealogy Files', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 83,
    slug: 'caixa-d-agua-limpeza-semestral-segura-e-sinais-de-contaminacao',
    file: 'docs/artigos/083-caixa-d-agua-limpeza-semestral.md',
    publishedAt: '2025-07-11T12:00:00.000Z',
    metaTitle: "Limpeza da caixa d'água semestral | PratiGuide",
    metaDescription: "Aprenda a limpar e desinfetar a caixa d'água a cada 6 meses na medida certa de água sanitária sem sabão, reconhecendo sinais de contaminação e riscos.",
    targetQuestion: "Como fazer a limpeza e desinfecção semestral da caixa d'água com segurança e identificar contaminação?",
    terms: ['manutenção preventiva', 'segurança no reparo', 'registro de água', 'vedação', 'ferramentas básicas', 'sifão', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: "Limpeza e desinfecção segura da caixa d'água em 5 passos",
      items: [
        { title: 'Passo 1: Fechar a entrada no dia anterior e deixar 20 cm de água', description: 'Tampe a saída para as torneiras antes de esfregar para não sujar os canos da casa.' },
        { title: 'Passo 2: Esfregar paredes e fundo apenas com esponja macia dedicada', description: 'Nunca use sabão, detergente nem escova de aço; retire o lodo com balde e pano limpo.' },
        { title: 'Passo 3: Encher e clorar com 1 L de água sanitária por 1.000 L por 2 horas', description: 'Mantenha o registro de entrada fechado durante todo o tempo de desinfecção.' },
        { title: 'Passo 4: Abrir torneiras e descargas para desinfetar a tubulação e esvaziar', description: 'Reaproveite a água clorada para lavar pisos externos, quintal e ralos.' },
        { title: 'Passo 5: Lavar a tampa, encher com água limpa, vedar bem e telar o ladrão', description: 'Anote a data da limpeza no lado externo e agende a próxima para 6 meses.' },
      ],
    },
    sources: [
      { title: "Sabesp: Manual Oficial de Limpeza e Desinfecção de Caixa d'Água Residencial", url: 'https://www.sabesp.com.br/', publisher: 'Sabesp' },
      { title: 'Ministério da Saúde / Anvisa: Portaria GM/MS nº 888/2021 (Água Potável)', url: 'https://www.gov.br/saude/', publisher: 'Ministério da Saúde' },
      { title: 'ABNT NBR 5626: Sistemas prediais de água fria e água quente', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 84,
    slug: 'propolis-e-geopropolis-coleta-usos-e-cuidados-na-manipulacao',
    file: 'docs/artigos/084-propolis-e-geopropolis-coleta-usos.md',
    publishedAt: '2025-07-13T12:00:00.000Z',
    metaTitle: 'Própolis e geoprópolis: guia seguro | PratiGuide',
    metaDescription: 'Entenda a diferença entre própolis, geoprópolis e cerume de abelhas sem ferrão, saiba coletar sem enfraquecer a caixa e conheça usos e cuidados.',
    targetQuestion: 'Qual a diferença entre própolis e geoprópolis de abelhas sem ferrão e como coletar e manipular com segurança?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'caixa racional', 'colônia', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa Meio Ambiente / Amazônia Oriental: Geoprópolis de meliponíneos', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Produtos das abelhas sem ferrão', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
