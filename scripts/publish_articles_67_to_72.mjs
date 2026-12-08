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
    num: 67,
    slug: 'immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca',
    file: 'docs/artigos/067-immich-alternativa-google-fotos.md',
    publishedAt: '2025-06-04T12:00:00.000Z',
    metaTitle: 'Immich: alternativa ao Google Fotos | PratiGuide',
    metaDescription: 'Conheça o Immich, alternativa self-hosted ao Google Fotos com busca por rosto e contexto local via Docker, importação do Takeout e backup 3-2-1.',
    targetQuestion: 'O Immich substitui o Google Fotos no servidor doméstico sem perder busca por rosto e linha do tempo?',
    terms: ['homelab', 'self-hosting', 'Docker', 'NAS', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    sources: [
      { title: 'Immich Official Documentation: Installation, Backup and Restore', url: 'https://immich.app/docs/overview/introduction', publisher: 'Immich' },
      { title: 'Immich Official GitHub Repository and Release Notes', url: 'https://github.com/immich-app/immich', publisher: 'Immich' },
      { title: 'immich-go: Bulk Upload and Google Takeout Migration Tool', url: 'https://github.com/simulot/immich-go', publisher: 'immich-go' },
    ],
  },
  {
    num: 68,
    slug: 'cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local',
    file: 'docs/artigos/068-cortinas-e-persianas-automatizadas-local.md',
    publishedAt: '2025-06-06T12:00:00.000Z',
    metaTitle: 'Cortinas e persianas locais no HA | PratiGuide',
    metaDescription: 'Compare robôs retrofit, motores tubulares, trilhos motorizados e relés locais Zigbee, Thread ou Shelly para automatizar cortinas sem nuvem.',
    targetQuestion: 'Como escolher motores, trilhos e protocolos locais para automatizar cortinas e persianas no Home Assistant?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'Zigbee', 'Matter', 'Thread', 'sensor', 'MQTT'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 passos para automatizar cortinas sem dor de cabeça',
      items: [
        { title: 'Passo 1: Conferir peso, largura e deslizamento do trilho atual', description: 'Resolva rodízios travados antes de instalar qualquer motor ou robô retrofit.' },
        { title: 'Passo 2: Escolher motorização compatível (retrofit, tubular, trilho ou 4 fios + relé)', description: 'Priorize Zigbee, Matter over Thread ou módulo relé Wi-Fi local com retorno de posição.' },
        { title: 'Passo 3: Calibrar os limites físicos de abertura (100%) e fechamento (0%)', description: 'Evita forçar correias, enrolar tecido ao contrário ou queimar o motor.' },
        { title: 'Passo 4: Integrar no Home Assistant e manter acionamento manual fácil', description: 'Use Touch Motion ou pulsador físico na parede para visitas e quedas de energia.' },
        { title: 'Passo 5: Criar rotinas úteis de despertar natural e proteção contra sol forte', description: 'Combine posição do sol e temperatura interna para reduzir o uso do ar-condicionado.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Cover Integration', url: 'https://www.home-assistant.io/integrations/cover/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Supported Devices: Curtain Motors and Blind Controllers', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'Shelly Official Knowledge Base: Shelly 2PM Cover Mode Calibration', url: 'https://kb.shelly.cloud/', publisher: 'Shelly' },
    ],
  },
  {
    num: 69,
    slug: 'privacidade-no-whatsapp-foto-visto-por-ultimo-grupos-e-confirmacao',
    file: 'docs/artigos/069-privacidade-no-whatsapp.md',
    publishedAt: '2025-06-08T12:00:00.000Z',
    metaTitle: 'Privacidade no WhatsApp passo a passo | PratiGuide',
    metaDescription: 'Configure foto de perfil, visto por último, bloqueio de grupos, silenciamento de ligações, PIN em duas etapas e backup criptografado no WhatsApp.',
    targetQuestion: 'Quais configurações de privacidade e segurança ativar no WhatsApp para evitar golpes?',
    terms: ['privacidade', 'golpe do Pix', 'phishing', 'autenticação em duas etapas (2FA)', 'passkeys', 'gerenciador de senhas', 'backup', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Checklist de 10 minutos para blindar sua conta do WhatsApp',
      items: [
        { title: 'Passo 1: Restringir Foto, Recado e Visto por último para Meus contatos', description: 'Impede desconhecidos de copiar sua foto de perfil para golpes de falso número novo.' },
        { title: 'Passo 2: Mudar Grupos para Meus contatos (ou Meus contatos, exceto...)', description: 'Bloqueia inclusão automática em grupos de spam e investimento falso.' },
        { title: 'Passo 3: Silenciar chamadas desconhecidas e proteger IP nas ligações', description: 'Ative em Privacidade > Ligações e Privacidade > Avançado.' },
        { title: 'Passo 4: Ativar Confirmação em duas etapas (PIN de 6 dígitos) e Passkey', description: 'Impede clonagem ou sequestro da conta mesmo se alguém capturar um SMS.' },
        { title: 'Passo 5: Ligar Backup criptografado de ponta a ponta e revisar WhatsApp Web', description: 'Salve a senha do backup no gerenciador de senhas e desconecte computadores antigos.' },
      ],
    },
    sources: [
      { title: 'Central de Ajuda Oficial do WhatsApp: Privacidade e Segurança', url: 'https://faq.whatsapp.com/', publisher: 'WhatsApp' },
      { title: 'Central de Ajuda Oficial do WhatsApp: Confirmação em duas etapas e Backup Criptografado', url: 'https://faq.whatsapp.com/1920866721452534', publisher: 'WhatsApp' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet e Boas Práticas em Mensageiros', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 70,
    slug: 'fotos-antigas-sem-legenda-datacao-por-roupa-estudio-e-tipo-de-papel',
    file: 'docs/artigos/070-fotos-antigas-sem-legenda-datacao.md',
    publishedAt: '2025-06-11T12:00:00.000Z',
    metaTitle: 'Como datar fotos antigas sem legenda | PratiGuide',
    metaDescription: 'Aprenda a estimar a década de fotos antigas de família sem legenda analisando tipo de papel, carimbo de estúdio, moda, cenário e idade aparente.',
    targetQuestion: 'Como datar fotos antigas de família sem legenda usando papel, estúdio e roupas?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'homônimo'],
    sources: [
      { title: 'Biblioteca Nacional: Hemeroteca Digital Brasileira', url: 'https://bndigital.bn.gov.br/hemeroteca-digital/', publisher: 'Biblioteca Nacional' },
      { title: 'Instituto Moreira Salles (IMS): Acervo Fotográfico Brasileiro dos séculos XIX e XX', url: 'https://ims.com.br/', publisher: 'IMS' },
      { title: 'FamilySearch Research Wiki: Identificando e Datando Fotografias Antigas', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 71,
    slug: 'vedacao-de-box-pia-e-janela-com-silicone-aplicacao-limpa-e-duravel',
    file: 'docs/artigos/071-vedacao-box-pia-janela-silicone.md',
    publishedAt: '2025-06-13T12:00:00.000Z',
    metaTitle: 'Vedação com silicone limpa e durável | PratiGuide',
    metaDescription: 'Saiba escolher entre silicone acético, neutro antimofo e selante PU, remover o selante velho e aplicar cordão perfeito no box, pia e janela.',
    targetQuestion: 'Qual silicone usar e como aplicar vedação limpa e durável em box, pia e janela sem mofar?',
    terms: ['vedação', 'manutenção preventiva', 'ferramentas básicas', 'segurança no reparo', 'sifão', 'registro de água', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Aplicação limpa de silicone em 5 passos que não solta nem mofa cedo',
      items: [
        { title: 'Passo 1: Remover 100% do silicone velho com estilete ou raspador', description: 'Silicone novo nunca adere bem sobre borracha antiga mofada ou solta.' },
        { title: 'Passo 2: Desengordurar com álcool 70% e garantir a fresta totalmente seca', description: 'Espere 6 a 12 horas sem banho no box ou use secador morno para secar o trilho.' },
        { title: 'Passo 3: Escolher o selante certo e delimitar bordas com fita crepe', description: 'Use neutro antimofo para alumínio/pedras, acético para vidro/louça e PU em janelas externas.' },
        { title: 'Passo 4: Cortar o bico a 45° e aplicar cordão contínuo sem pressa', description: 'Acione a trava de alívio da pistola no fim de cada trecho para não escorrer.' },
        { title: 'Passo 5: Alisar com água + detergente, tirar a fita na hora e curar 24h', description: 'Retire a fita crepe com o silicone ainda fresco e evite molhar durante a cura.' },
      ],
    },
    sources: [
      { title: 'Dowsil / Dow Brasil: Guia de Seleção de Selantes de Silicone Acético vs. Neutro', url: 'https://www.dow.com/', publisher: 'Dow / Dowsil' },
      { title: 'Sika Brasil: Fichas Técnicas de Selantes Sanitários, Neutros e Poliuretano (PU)', url: 'https://bra.sika.com/', publisher: 'Sika Brasil' },
      { title: 'Tekbond / Saint-Gobain: Manual de Aplicação de Silicones e Selantes na Construção Civil', url: 'https://www.tekbond.com.br/', publisher: 'Tekbond' },
    ],
  },
  {
    num: 72,
    slug: 'colheita-de-mel-de-abelhas-nativas-epoca-higiene-e-quanto-deixar-para',
    file: 'docs/artigos/072-colheita-de-mel-abelhas-nativas.md',
    publishedAt: '2025-06-15T12:00:00.000Z',
    metaTitle: 'Colheita de mel de abelhas nativas | PratiGuide',
    metaDescription: 'Saiba a época certa para colher mel de abelhas sem ferrão, quanto deixar na caixa, como extrair com seringa higienizada e por que refrigerar.',
    targetQuestion: 'Quando e como colher mel de abelhas sem ferrão com higiene e sem prejudicar a colônia?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Colheita higiênica de mel de abelhas nativas em 5 passos',
      items: [
        { title: 'Passo 1: Confirmar colônia madura e melgueira cheia de potes fechados', description: 'Escolha dia seco e ensolarado (10h-15h) no fim da florada principal e preserve todo o ninho.' },
        { title: 'Passo 2: Retirar apenas a melgueira e fechar a caixa em menos de 30 segundos', description: 'Leve a melgueira coberta para uma sala fechada e limpa, longe de moscas e poeira.' },
        { title: 'Passo 3: Separar visualmente potes de mel fechados e desviar 100% do pólen', description: 'Perfurar pólen contamina o mel e atrai forídeos; deixe 20% a 30% de reserva.' },
        { title: 'Passo 4: Perfurar o topo do pote e sugar com seringa ou bomba sanitizada', description: 'Transfira para vidro esterilizado e totalmente seco, sem espremer os potes com a mão.' },
        { title: 'Passo 5: Limpar respingos, vedar a melgueira devolvida e refrigerar o mel', description: 'Passe fita crepe nas junções da caixa e leve o frasco rotulado imediatamente à geladeira.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa Amazônia Oriental / Meio Ambiente: Boas práticas de colheita de mel de abelhas sem ferrão', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Características do mel nativo', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
