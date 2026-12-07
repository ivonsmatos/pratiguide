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
    lastFactCheckedAt: '2026-12-07',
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
    num: 19,
    slug: 'raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade',
    file: 'docs/artigos/019-raid-0-1-5-6-e-10-explicado.md',
    publishedAt: '2025-02-12T12:00:00.000Z',
    metaTitle: 'RAID 0, 1, 5, 6 e 10 explicado | PratiGuide',
    metaDescription: 'Entenda a diferença entre RAID 0, 1, 5, 6 e 10, o espaço útil de cada arranjo, riscos de rebuild e por que RAID não substitui backup.',
    targetQuestion: 'Qual nível de RAID protege seus arquivos de verdade no NAS doméstico?',
    terms: ['RAID', 'homelab', 'NAS', 'self-hosting', 'Docker', 'backup 3-2-1', 'rede local', 'servidor caseiro'],
    sources: [
      { title: 'OpenZFS Documentation: VDEV Types & Redundancy', url: 'https://openzfs.github.io/openzfs-docs/', publisher: 'OpenZFS' },
      { title: 'TrueNAS Documentation: Storage Pools and ZFS', url: 'https://www.truenas.com/docs/', publisher: 'iXsystems / TrueNAS' },
      { title: 'Linux Kernel MDADM RAID Guide', url: 'https://raid.wiki.kernel.org/', publisher: 'Linux RAID Wiki' },
    ],
  },
  {
    num: 20,
    slug: 'coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar',
    file: 'docs/artigos/020-coordenador-zigbee-como-escolher-e-posicionar.md',
    publishedAt: '2025-02-14T12:00:00.000Z',
    metaTitle: 'Coordenador Zigbee: escolha e posição | PratiGuide',
    metaDescription: 'Compare coordenadores Zigbee USB e PoE, chipsets CC2652P e EFR32, ajuste canais longe do Wi-Fi 2,4 GHz e elimine ruído de USB 3.0.',
    targetQuestion: 'Como escolher e posicionar um coordenador Zigbee para a casa conectada não cair?',
    terms: ['Zigbee', 'Home Assistant', 'automação local', 'sem nuvem', 'MQTT', 'Matter', 'Thread', 'sensor'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Ordem certa para montar sua malha Zigbee em 5 passos',
      items: [
        { title: 'Passo 1: Posicionar longe de USB 3.0 e do roteador Wi-Fi', description: 'Use cabo extensor USB 2.0 ou coordenador PoE em local aberto e central.' },
        { title: 'Passo 2: Escolher canal Zigbee sem sobreposição', description: 'Fixe o Wi-Fi 2,4 GHz nos canais 1 ou 6 e o Zigbee no canal 25 ou 20.' },
        { title: 'Passo 3: Parear primeiro os dispositivos ligados na tomada', description: 'Tomadas, relés com neutro e lâmpadas energizadas formam a espinha dorsal mesh.' },
        { title: 'Passo 4: Aguardar a estabilização das rotas (15 a 30 min)', description: 'Deixe os roteadores trocarem tabelas antes de adicionar sensores a bateria.' },
        { title: 'Passo 5: Parear sensores a bateria no local definitivo', description: 'Vincule cada sensor já no cômodo onde vai trabalhar para evitar rotas ruins.' },
      ],
    },
    sources: [
      { title: 'Zigbee2MQTT: Supported Adapters & Network Stability', url: 'https://www.zigbee2mqtt.io/guide/adapters/', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant: Zigbee Home Automation (ZHA)', url: 'https://www.home-assistant.io/integrations/zha/', publisher: 'Home Assistant' },
      { title: 'Intel White Paper: USB 3.0 Radio Frequency Interference Impact on 2.4 GHz', url: 'https://www.usb.org/document-library/usb-30-radio-frequency-interference-impact-24-ghz-wireless-devices', publisher: 'USB-IF / Intel' },
    ],
  },
  {
    num: 21,
    slug: 'golpe-do-pix-os-roteiros-mais-usados-e-como-interromper-a-conversa',
    file: 'docs/artigos/021-golpe-do-pix-roteiros-e-como-interromper.md',
    publishedAt: '2025-02-16T12:00:00.000Z',
    metaTitle: 'Golpe do Pix: roteiros e como agir | PratiGuide',
    metaDescription: 'Reconheça os 5 roteiros do golpe do Pix, veja frases prontas para encerrar a conversa, reduza limites no banco e saiba acionar o MED.',
    targetQuestion: 'Quais são os roteiros mais comuns do golpe do Pix e como interromper na hora?',
    terms: ['golpe do Pix', 'phishing', 'autenticação em duas etapas (2FA)', 'gerenciador de senhas', 'privacidade', 'backup', 'passkeys', 'VPN'],
    sources: [
      { title: 'Banco Central do Brasil: Segurança no Pix e MED', url: 'https://www.bcb.gov.br/estabilidadefinanceira/pix', publisher: 'Banco Central do Brasil' },
      { title: 'CERT.br: Cartilha de Segurança para Internet', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Febraban: Guia contra golpes financeiros e engenharia social', url: 'https://antifraudes.febraban.org.br/', publisher: 'Febraban' },
    ],
  },
  {
    num: 22,
    slug: 'familysearch-gratuito-busca-de-registros-sem-cair-em-homonimos',
    file: 'docs/artigos/022-familysearch-gratuito-busca-sem-homonimos.md',
    publishedAt: '2025-02-19T12:00:00.000Z',
    metaTitle: 'FamilySearch gratuito sem homônimos | PratiGuide',
    metaDescription: 'Aprenda a buscar registros e livros sem índice no Catálogo do FamilySearch usando curingas e 3 provas para evitar homônimos.',
    targetQuestion: 'Como pesquisar no FamilySearch gratuito sem confundir ancestrais com homônimos?',
    terms: ['FamilySearch', 'homônimo', 'árvore genealógica', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'ancestral'],
    sources: [
      { title: 'FamilySearch: Pesquisa de Registros Históricos e Catálogo', url: 'https://www.familysearch.org/pt/', publisher: 'FamilySearch' },
      { title: 'FamilySearch Research Wiki: Brasil Genealogia', url: 'https://www.familysearch.org/pt/wiki/Brasil_Genealogia', publisher: 'FamilySearch' },
      { title: 'Arquivo Nacional: Acervos de registro civil e imigração', url: 'https://www.gov.br/arquivonacional', publisher: 'Arquivo Nacional' },
    ],
  },
  {
    num: 23,
    slug: 'chuveiro-que-nao-esquenta-ou-desarma-resistencia-fiacao-e-disjuntor',
    file: 'docs/artigos/023-chuveiro-nao-esquenta-ou-desarma.md',
    publishedAt: '2025-02-21T12:00:00.000Z',
    metaTitle: 'Chuveiro não esquenta ou desarma | PratiGuide',
    metaDescription: 'Diagnostique resistência, bitola de fios e disjuntor do chuveiro, troque a resistência com segurança e saiba quando chamar eletricista.',
    targetQuestion: 'Por que o chuveiro não esquenta ou desarma o disjuntor e o que fazer com segurança?',
    terms: ['disjuntor', 'quadro de luz', 'segurança no reparo', 'manutenção preventiva', 'ferramentas básicas', 'vedação', 'registro de água', 'sifão'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo seguro para trocar a resistência do chuveiro em 6 passos',
      items: [
        { title: 'Passo 1: Desligar o disjuntor do chuveiro (ou geral)', description: 'Confirme com piso e mãos secos que não há energia chegando ao aparelho.' },
        { title: 'Passo 2: Colocar o seletor na posição DESLIGADO', description: 'Evita ligar a resistência nova acidentalmente antes de encher a câmara de água.' },
        { title: 'Passo 3: Conferir modelo, tensão (127V/220V) e potência', description: 'Compre a resistência exata pela etiqueta original do chuveiro.' },
        { title: 'Passo 4: Encaixar com firmeza nos pinos limpos', description: 'Limpe resíduos dos pinos e troque o anel de vedação se estiver ressecado.' },
        { title: 'Passo 5: Encher o chuveiro de água fria antes de religar a luz', description: 'Abra o registro por 30 segundos com o disjuntor desligado para eliminar ar.' },
        { title: 'Passo 6: Religar o disjuntor e testar no morno/quente', description: 'Se o disjuntor desarmar ou houver cheiro de queimado, pare e chame eletricista.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 5410: Instalações elétricas de baixa tensão (referência normativa)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Cartilha de segurança elétrica residencial', url: 'https://abracopel.org/', publisher: 'Abracopel' },
      { title: 'Lorenzetti: Manuais técnicos de duchas e chuveiros elétricos', url: 'https://www.lorenzetti.com.br/', publisher: 'Lorenzetti' },
    ],
  },
  {
    num: 24,
    slug: 'onde-instalar-o-meliponario-sol-sombra-vento-agua-e-distancia-de',
    file: 'docs/artigos/024-onde-instalar-o-meliponario.md',
    publishedAt: '2025-02-23T12:00:00.000Z',
    metaTitle: 'Onde instalar o meliponário | PratiGuide',
    metaDescription: 'Escolha o ponto ideal para sua caixa de abelhas sem ferrão avaliando sol da manhã, sombra à tarde, formigas, vento e vizinhos.',
    targetQuestion: 'Qual é o melhor local para instalar o meliponário em casa ou na varanda?',
    terms: ['meliponário', 'abelha sem ferrão', 'caixa racional', 'jataí', 'mandaçaia', 'uruçu', 'colônia', 'meliponicultura'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'CONAMA: Resolução nº 496/2020 (Meliponicultura)', url: 'https://www.in.gov.br/en/web/dou/-/resolucao-conama-n-496-de-19-de-agosto-de-2020-273215880', publisher: 'CONAMA / DOU' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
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
