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
    num: 55,
    slug: 'pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos',
    file: 'docs/artigos/055-pi-hole-na-rede-inteira.md',
    publishedAt: '2025-05-07T12:00:00.000Z',
    metaTitle: 'Pi-hole na rede inteira passo a passo | PratiGuide',
    metaDescription: 'Instale o Pi-hole via Docker, bloqueie rastreadores e anúncios em TVs e celulares sem quebrar sites e configure o DHCP do roteador com segurança.',
    targetQuestion: 'Como instalar o Pi-hole na rede doméstica inteira para bloquear anúncios e rastreadores?',
    terms: ['homelab', 'rede local', 'Docker', 'self-hosting', 'servidor caseiro', 'NAS', 'backup 3-2-1', 'RAID'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 passos para colocar o Pi-hole na rede da casa',
      items: [
        { title: 'Passo 1: Fixar o IP do servidor e liberar a porta 53', description: 'No Ubuntu, desative DNSStubListener do systemd-resolved antes de subir o contêiner.' },
        { title: 'Passo 2: Subir o contêiner Pi-hole com Docker Compose', description: 'Mapeie portas 53/tcp, 53/udp, 8080:80 e volume ./etc-pihole.' },
        { title: 'Passo 3: Testar em 1 único aparelho antes de mexer no roteador', description: 'Valide no Query Log que as consultas estão respondendo sem falhas.' },
        { title: 'Passo 4: Apontar o DNS do DHCP do roteador para o Pi-hole', description: 'Evite colocar 8.8.8.8 como secundário para não vazar metade dos anúncios.' },
        { title: 'Passo 5: Usar lista equilibrada e grupos de exceção', description: 'Mantenha lista curada (padrão ou HaGeZi Normal/OISD) para não quebrar sites da família.' },
      ],
    },
    sources: [
      { title: 'Pi-hole Official Documentation: Docker & Network Setup', url: 'https://docs.pi-hole.net/', publisher: 'Pi-hole' },
      { title: 'HaGeZi DNS Blocklists: Curated Multi-Level Lists', url: 'https://github.com/hagezi/dns-blocklists', publisher: 'HaGeZi' },
      { title: 'NLnet Labs: Unbound Recursive DNS Resolver', url: 'https://nlnetlabs.nl/projects/unbound/about/', publisher: 'NLnet Labs' },
    ],
  },
  {
    num: 56,
    slug: 'fechadura-inteligente-sem-nuvem-seguranca-bateria-e-plano-b-sem-chave',
    file: 'docs/artigos/056-fechadura-inteligente-sem-nuvem.md',
    publishedAt: '2025-05-09T12:00:00.000Z',
    metaTitle: 'Fechadura inteligente sem nuvem | PratiGuide',
    metaDescription: 'Escolha fechadura smart Zigbee ou Matter/Thread que abre 100% offline, confira pilhas, senha anti-espião e monte seu plano B com USB-C e chave.',
    targetQuestion: 'Como escolher uma fechadura inteligente sem nuvem segura com bateria durável e plano B?',
    terms: ['automação local', 'sem nuvem', 'Zigbee', 'Matter', 'Thread', 'Home Assistant', 'sensor', 'MQTT'],
    sources: [
      { title: 'Home Assistant: Lock Integration & Local Matter/Zigbee Control', url: 'https://www.home-assistant.io/integrations/lock/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT: Supported Smart Locks Catalog', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'OWASP Internet of Things Security Guidelines', url: 'https://owasp.org/www-project-internet-of-things/', publisher: 'OWASP' },
    ],
  },
  {
    num: 57,
    slug: 'atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia',
    file: 'docs/artigos/057-atualizacoes-automaticas-defesa-gratuita.md',
    publishedAt: '2025-05-11T12:00:00.000Z',
    metaTitle: 'Atualizações automáticas: defesa gratuita | PratiGuide',
    metaDescription: 'Ative atualizações automáticas no celular, navegador, PC e roteador sem atrapalhar o trabalho e bloqueie ataques que exploram falhas conhecidas.',
    targetQuestion: 'Por que ativar atualizações automáticas é a defesa gratuita mais importante no celular e PC?',
    terms: ['privacidade', 'phishing', 'backup', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'VPN', 'golpe do Pix'],
    sources: [
      { title: 'CISA Secure Our World: Update Software Automatically', url: 'https://www.cisa.gov/secure-our-world/update-software', publisher: 'CISA' },
      { title: 'CERT.br: Cartilha de Segurança (Atualizações e Códigos Maliciosos)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Apple, Google & Microsoft Official Security Update Support Pages', url: 'https://support.apple.com/pt-br/100100', publisher: 'Apple / Google / Microsoft' },
    ],
  },
  {
    num: 58,
    slug: 'ancestrais-africanos-e-escravizados-fontes-limites-e-pesquisa-com',
    file: 'docs/artigos/058-ancestrais-africanos-e-escravizados.md',
    publishedAt: '2025-05-14T12:00:00.000Z',
    metaTitle: 'Ancestrais africanos e escravizados | PratiGuide',
    metaDescription: 'Conheça as fontes reais preservadas no Brasil (livros paroquiais, ingênuos, alforrias, inventários e irmandades) para pesquisar ancestrais negros com respeito.',
    targetQuestion: 'Quais documentos existem no Brasil para pesquisar ancestrais africanos e escravizados com rigor e respeito?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Caminho documental respeitoso em 5 passos no Brasil',
      items: [
        { title: 'Passo 1: Esgotar história oral e certidões pós-1888', description: 'Registre município, freguesia, fazenda e a história da adoção do sobrenome.' },
        { title: 'Passo 2: Consultar livros paroquiais (incluindo livros de Ingênuos e Escravos)', description: 'Anote mãe, condição jurídica, origem/nação e todos os padrinhos de batismo.' },
        { title: 'Passo 3: Pesquisar cartas de alforria e inventários em Arquivos Públicos', description: 'Use a freguesia e a propriedade como chave para localizar núcleos familiares inteiros.' },
        { title: 'Passo 4: Contextualizar origens africanas e portos em SlaveVoyages', description: 'Entenda o sentido histórico das nações registradas e respeite os limites da travessia.' },
        { title: 'Passo 5: Preservar a memória familiar com dignidade', description: 'Registre nomes, ofícios, laços e conquistas após a liberdade em um dossiê da família.' },
      ],
    },
    sources: [
      { title: 'Arquivo Nacional: Fontes sobre Escravidão, Alforrias e Emancipação', url: 'https://www.gov.br/arquivonacional', publisher: 'Arquivo Nacional' },
      { title: 'SlaveVoyages: Trans-Atlantic & Intra-American Slave Trade Database', url: 'https://www.slavevoyages.org/', publisher: 'SlaveVoyages Consortium' },
      { title: 'Fundação Cultural Palmares: Certificação de Comunidades Quilombolas', url: 'https://www.gov.br/palmares', publisher: 'Fundação Cultural Palmares' },
    ],
  },
  {
    num: 59,
    slug: 'furadeira-sem-medo-broca-certa-para-parede-madeira-metal-e-concreto',
    file: 'docs/artigos/059-furadeira-sem-medo-broca-certa.md',
    publishedAt: '2025-05-16T12:00:00.000Z',
    metaTitle: 'Furadeira sem medo: broca certa | PratiGuide',
    metaDescription: 'Identifique pela ponta a broca certa (vídea, três pontas, HSS e porcelanato), saiba quando usar impacto e fure paredes sem acertar canos ou fios.',
    targetQuestion: 'Qual broca e configuração de furadeira usar em parede, concreto, azulejo, madeira e metal?',
    terms: ['ferramentas básicas', 'segurança no reparo', 'manutenção preventiva', 'vedação', 'disjuntor', 'quadro de luz', 'registro de água', 'sifão'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como fazer um furo limpo e seguro na parede em 5 passos',
      items: [
        { title: 'Passo 1: Checar linhas de tomadas/canos e bater na parede', description: 'Evite faixas verticais/horizontais de caixinhas e registros; confirme se é alvenaria ou drywall.' },
        { title: 'Passo 2: Escolher a broca certa e marcar profundidade com fita crepe', description: 'Use o mesmo diâmetro da bucha + 5 mm extras marcados com fita na broca.' },
        { title: 'Passo 3: Prender firme no mandril desligado e colar envelope de poeira', description: 'Coloque óculos de proteção e cole fita crepe sobre o ponto em superfícies lisas.' },
        { title: 'Passo 4: Furar reto a 90° (impacto só em tijolo/concreto!)', description: 'Comece devagar, mantenha pressão firme e saia com a broca girando no mesmo sentido.' },
        { title: 'Passo 5: Encaixar a bucha justa até ficar rente à parede', description: 'Se ficar folgada em tijolo oco, troque por bucha universal FU.' },
      ],
    },
    sources: [
      { title: 'Bosch & Makita: Guias Técnicos de Seleção de Brocas e Perfuração', url: 'https://www.bosch-professional.com/br/pt/', publisher: 'Bosch' },
      { title: 'Fischer Fixações: Manual de Buchas e Diâmetros de Perfuração', url: 'https://www.fischer.com.br/', publisher: 'Fischer' },
      { title: 'ABNT NBR 5410 e NBR 5626: Segurança em Instalações Elétricas e Hidráulicas', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
    ],
  },
  {
    num: 60,
    slug: 'forideos-e-outros-inimigos-armadilhas-higiene-e-prevencao-no',
    file: 'docs/artigos/060-forideos-e-outros-inimigos-meliponario.md',
    publishedAt: '2025-05-18T12:00:00.000Z',
    metaTitle: 'Forídeos no meliponário: prevenção | PratiGuide',
    metaDescription: 'Reconheça o forídeo em segundos, faça armadilha de vinagre de maçã sem veneno, aplique 6 regras de higiene e salve colônias atacadas.',
    targetQuestion: 'Como prevenir e controlar forídeos e outros inimigos no meliponário sem usar veneno?',
    terms: ['meliponário', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponicultura', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa Meio Ambiente: Controle de Forídeos (Pseudohypocera kerteszi)', url: 'https://www.embrapa.br/meio-ambiente', publisher: 'Embrapa' },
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
