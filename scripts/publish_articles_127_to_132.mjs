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
    num: 127,
    slug: 'smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer',
    file: 'docs/artigos/127-smart-disco-rigido-sinais-hd-vai-morrer.md',
    publishedAt: '2025-10-22T12:00:00.000Z',
    metaTitle: 'SMART do disco rígido: sinais de falha | PratiGuide',
    metaDescription: 'Aprenda a ler os 5 atributos S.M.A.R.T. críticos (IDs 5, 187, 188, 197 e 198) no Linux, Windows e NAS para prever a falha do HD antes de perder dados.',
    targetQuestion: 'Quais atributos do S.M.A.R.T. indicam de verdade que um disco rígido (HD) ou SSD está prestes a morrer?',
    terms: ['homelab', 'NAS', 'RAID', 'backup 3-2-1', 'servidor caseiro', 'self-hosting'],
    sources: [
      { title: 'Backblaze: What SMART Stats Indicate Hard Drive Failures', url: 'https://www.backblaze.com/blog/what-smart-stats-indicate-hard-drive-failures/', publisher: 'Backblaze' },
      { title: 'smartmontools Official Documentation and Wiki', url: 'https://www.smartmontools.org/', publisher: 'smartmontools' },
      { title: 'NVM Express Official Specification: SMART / Health Log', url: 'https://nvmexpress.org/', publisher: 'NVM Express' },
    ],
  },
  {
    num: 128,
    slug: 'dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar',
    file: 'docs/artigos/128-dashboard-casa-tablet-painel-simples-familia.md',
    publishedAt: '2025-10-24T12:00:00.000Z',
    metaTitle: 'Dashboard da casa no tablet simples | PratiGuide',
    metaDescription: 'Monte um painel do Home Assistant no tablet de parede com usuário restrito, Fully Kiosk Browser, proteção da bateria (25%-80%) e controles simples.',
    targetQuestion: 'Como montar um dashboard simples no tablet de parede com Home Assistant para toda a família usar sem estufar a bateria?',
    terms: ['Home Assistant', 'automação local', 'casa inteligente sem nuvem', 'Zigbee', 'Matter', 'Thread'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Montando o tablet de parede da casa em 4 passos',
      items: [
        { title: 'Passo 1: Criar usuário não-administrador e painel exclusivo em Seções', description: 'Esconde menus técnicos e deixa apenas cenas, luzes e alertas essenciais na tela.' },
        { title: 'Passo 2: Configurar Fully Kiosk Browser (Android) ou Acesso Guiado (iPad)', description: 'Ativa tela cheia, desligamento automático da tela e despertar por aproximação.' },
        { title: 'Passo 3: Proteger a bateria contra carga 100% contínua (limite 25% a 80%)', description: 'Use modo nativo Proteger Bateria (Samsung/Lenovo) ou tomada inteligente automatizada.' },
        { title: 'Passo 4: Fixar em altura ergonômica (1,40 m a 1,50 m) com cabo 90° seguro', description: 'Evita sol direto na tela e garante manutenção fácil.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Dashboards and Sections View', url: 'https://www.home-assistant.io/dashboards/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Official Documentation: Fully Kiosk Browser Integration', url: 'https://www.home-assistant.io/integrations/fully_kiosk/', publisher: 'Home Assistant' },
      { title: 'Apple Support: Usar o Acesso Guiado no iPad', url: 'https://support.apple.com/pt-br/111795', publisher: 'Apple' },
    ],
  },
  {
    num: 129,
    slug: 'casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas',
    file: 'docs/artigos/129-casa-conectada-segura-senhas-padrao-rede-visitas.md',
    publishedAt: '2025-10-26T12:00:00.000Z',
    metaTitle: 'Casa conectada segura e rede de visitas | PratiGuide',
    metaDescription: 'Proteja sua casa conectada em 20 minutos: troque senhas padrão do roteador, desligue WPS e UPnP, ative Rede de Visitas isolada e atualize firmwares.',
    targetQuestion: 'Como proteger uma casa conectada com ajustes gratuitos no roteador, senhas padrão, atualizações e rede de visitas?',
    terms: ['privacidade', 'rede local', 'gerenciador de senhas', 'VPN', 'Zigbee', 'casa inteligente sem nuvem'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindagem da rede doméstica e IoT em 5 passos',
      items: [
        { title: 'Passo 1: Trocar a senha administrativa padrão do roteador e desligar acesso WAN', description: 'Impede invasão externa e sequestro de DNS na rede da casa.' },
        { title: 'Passo 2: Ajustar Wi-Fi para WPA2-AES/WPA3 e desativar WPS e UPnP', description: 'Fecha brechas conhecidas de força bruta e abertura automática de portas.' },
        { title: 'Passo 3: Ativar Rede de Visitas (Guest Wi-Fi) com isolamento de clientes', description: 'Convidados e aparelhos IoT genéricos acessam internet sem ver seus PCs nem NAS.' },
        { title: 'Passo 4: Auditar dispositivos conectados e remover TV Boxes piratas', description: 'Troque senhas padrão em câmeras/impressoras e elimine hardware comprometido.' },
        { title: 'Passo 5: Revisar firmwares trimestralmente e preferir Zigbee/Thread local', description: 'Reduz exposição na nuvem e mantém o Wi-Fi leve e protegido.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Fascículo de Internet das Coisas (IoT) e Redes Sem Fio', url: 'https://cartilha.cert.br/fasciculos/iot/fasciculo-iot.pdf', publisher: 'CERT.br / NIC.br' },
      { title: 'Anatel: Alertas de Segurança sobre TV Boxes Irregulares', url: 'https://www.gov.br/anatel/', publisher: 'Anatel' },
      { title: 'CISA / NIST: Home Network Security and IoT Recommendations', url: 'https://www.cisa.gov/', publisher: 'CISA' },
    ],
  },
  {
    num: 130,
    slug: 'filhos-naturais-expostos-e-adocoes-em-registros-antigos-leitura',
    file: 'docs/artigos/130-filhos-naturais-expostos-adocoes-registros-antigos.md',
    publishedAt: '2025-10-29T12:00:00.000Z',
    metaTitle: 'Filhos naturais e expostos em registros | PratiGuide',
    metaDescription: 'Entenda termos antigos como filho natural, exposto, enjeitado e legitimação em cartórios e igrejas do Brasil, onde achar pistas e como registrar com ética.',
    targetQuestion: 'Como interpretar e pesquisar filhos naturais, expostos e adoções em registros paroquiais e civis antigos com sensibilidade?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento'],
    sources: [
      { title: 'Arquivo Nacional: Guias de Fontes sobre Expostos e Família no Brasil', url: 'https://www.gov.br/arquivonacional/', publisher: 'Arquivo Nacional' },
      { title: 'ECA (Lei nº 8.069/1990, Art. 48) e Constituição Federal de 1988', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8069.htm', publisher: 'Planalto / Brasil' },
      { title: 'FamilySearch Research Wiki: Glossário de Termos Eclesiásticos do Brasil', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 131,
    slug: 'geladeira-ar-condicionado-e-coifa-limpeza-que-reduz-consumo-e-quebra',
    file: 'docs/artigos/131-geladeira-ar-condicionado-coifa-limpeza-consumo.md',
    publishedAt: '2025-10-31T12:00:00.000Z',
    metaTitle: 'Limpeza de geladeira, ar e coifa | PratiGuide',
    metaDescription: 'Limpe filtros do ar-condicionado, grade traseira e borracha da geladeira e telas da coifa com segurança para reduzir a conta de luz e evitar quebras.',
    targetQuestion: 'Como limpar geladeira, ar-condicionado e coifa corretamente em casa para reduzir o consumo de energia e evitar quebras?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'quadro de luz', 'disjuntor', 'ferramentas básicas'],
    sources: [
      { title: 'Procel / Eletrobras: Uso Eficiente de Energia em Geladeiras e Ar-Condicionado', url: 'https://www.procelinfo.com.br/', publisher: 'Procel' },
      { title: 'Inmetro: ENCE e Manutenção de Eletrodomésticos', url: 'https://www.gov.br/inmetro/', publisher: 'Inmetro' },
      { title: 'ABNT NBR 5410: Circuitos Dedicados para Eletrodomésticos', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 132,
    slug: 'umidade-mofo-e-condensacao-na-caixa-ventilacao-e-localizacao-certas',
    file: 'docs/artigos/132-umidade-mofo-condensacao-caixa-abelhas.md',
    publishedAt: '2025-11-02T12:00:00.000Z',
    metaTitle: 'Umidade e mofo na caixa de abelhas | PratiGuide',
    metaDescription: 'Elimine condensação e mofo na caixa racional de abelhas sem ferrão corrigindo volume interno, beiral, madeira grossa, isolamento sob a tampa e sol da manhã.',
    targetQuestion: 'Como evitar e corrigir umidade, condensação e mofo dentro da caixa racional de abelhas sem ferrão sem prejudicar o ninho?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'caixa racional', 'colônia', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resgate seguro de caixa com umidade ou mofo em 5 passos',
      items: [
        { title: 'Passo 1: Agir apenas em dia quente (> 22 °C) e ensolarado', description: 'Evita choque térmico nas crias durante a correção.' },
        { title: 'Passo 2: Secar condensação no acetato e paredes com papel-toalha limpo', description: 'Nunca esfregue discos de cria nem rompa potes sadios.' },
        { title: 'Passo 3: Retirar melgueiras vazias e potes fermentados/mofados', description: 'Reduz volume ocioso e evita cheiro que atrai forídeos.' },
        { title: 'Passo 4: Trocar para caixa seca se a madeira estiver encharcada ou podre', description: 'Mantenha as mesmas medidas internas e o mesmo ponto do meliponário.' },
        { title: 'Passo 5: Corrigir telhado com beiral, sol suave da manhã e EVA sob a tampa', description: 'Elimina o choque térmico e impede o retorno do mofo.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Boas Práticas de Construção e Abrigo de Caixas Racionais', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Sanidade e Conforto Térmico em Meliponários', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
