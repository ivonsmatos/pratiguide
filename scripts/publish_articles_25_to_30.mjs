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
    num: 25,
    slug: 'backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez',
    file: 'docs/artigos/025-backup-3-2-1-no-homelab.md',
    publishedAt: '2025-02-26T12:00:00.000Z',
    metaTitle: 'Backup 3-2-1 no homelab: guia prático | PratiGuide',
    metaDescription: 'Aplique a regra 3-2-1 no homelab com Restic ou BorgBackup, HD offline e nuvem criptografada, e teste a restauração antes de precisar.',
    targetQuestion: 'Como aplicar a regra de backup 3-2-1 no homelab sem gastar demais?',
    terms: ['backup 3-2-1', 'homelab', 'NAS', 'RAID', 'self-hosting', 'Docker', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 passos para colocar o backup 3-2-1 de pé',
      items: [
        { title: 'Passo 1: Separar pastas Ouro (insubstituíveis)', description: 'Liste fotos, documentos, cofres e dumps de banco antes de configurar a rotina.' },
        { title: 'Passo 2: Configurar Cópia 2 em HD USB offline', description: 'Use Restic ou BorgBackup criptografado e desconecte o HD ao concluir.' },
        { title: 'Passo 3: Configurar Cópia 3 fora de casa', description: 'Envie snapshots criptografados para nuvem S3 barata com Object Lock ou servidor remoto.' },
        { title: 'Passo 4: Salvar senhas e chaves fora do servidor', description: 'Guarde a chave do repositório no cofre da família e em papel em local seguro.' },
        { title: 'Passo 5: Testar restauração a cada trimestre', description: 'Restaure 3 arquivos reais em pasta temporária e confirme a integridade.' },
      ],
    },
    sources: [
      { title: 'CISA: 3-2-1 Backup Strategy & Ransomware Resilience', url: 'https://www.cisa.gov/stopransomware', publisher: 'CISA' },
      { title: 'Restic Official Documentation: Fast, Secure Backups', url: 'https://restic.readthedocs.io/', publisher: 'Restic' },
      { title: 'CERT.br: Fascículo de Backup e Recuperação de Dados', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 26,
    slug: 'lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair',
    file: 'docs/artigos/026-lampadas-inteligentes-sem-internet.md',
    publishedAt: '2025-02-28T12:00:00.000Z',
    metaTitle: 'Lâmpadas inteligentes sem internet | PratiGuide',
    metaDescription: 'Escolha lâmpadas Zigbee, Matter ou Wi-Fi local, ajuste power-on behavior e resolva o interruptor na parede para funcionar offline.',
    targetQuestion: 'Quais lâmpadas inteligentes continuam funcionando quando a internet cai?',
    terms: ['Zigbee', 'Home Assistant', 'automação local', 'sem nuvem', 'Matter', 'Thread', 'MQTT', 'sensor'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como instalar e testar lâmpadas inteligentes offline em 5 passos',
      items: [
        { title: 'Passo 1: Escolher protocolo local (Zigbee, Matter ou ESPHome)', description: 'Evite lâmpadas Wi-Fi que dependam de nuvem proprietária para comandos.' },
        { title: 'Passo 2: Parear no ZHA, Zigbee2MQTT ou Matter local', description: 'Nomeie cada entidade por cômodo e função para manter automações limpas.' },
        { title: 'Passo 3: Ajustar o comportamento pós-queda de energia', description: 'Configure power-on behavior para off ou previous nos quartos.' },
        { title: 'Passo 4: Resolver o interruptor físico', description: 'Use em abajures, aplique modo desacoplado ou binding direto Zigbee.' },
        { title: 'Passo 5: Testar com o cabo de internet desconectado', description: 'Desligue a WAN do roteador e confirme que botões e cenas seguem ativos.' },
      ],
    },
    sources: [
      { title: 'Home Assistant: Local Integrations (ZHA, Matter & ESPHome)', url: 'https://www.home-assistant.io/integrations/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT: Supported Devices & Binding Guide', url: 'https://www.zigbee2mqtt.io/guide/usage/binding.html', publisher: 'Zigbee2MQTT' },
      { title: 'Connectivity Standards Alliance: Zigbee & Matter Specifications', url: 'https://csa-iot.org/', publisher: 'CSA' },
    ],
  },
  {
    num: 27,
    slug: 'phishing-por-e-mail-sms-e-whatsapp-teste-pratico-para-reconhecer',
    file: 'docs/artigos/027-phishing-email-sms-whatsapp.md',
    publishedAt: '2025-03-02T12:00:00.000Z',
    metaTitle: 'Phishing por e-mail, SMS e WhatsApp | PratiGuide',
    metaDescription: 'Faça o teste prático de 15 segundos para identificar links falsos, e-mails clonados e golpes de SMS ou WhatsApp antes de clicar.',
    targetQuestion: 'Como reconhecer phishing por e-mail, SMS e WhatsApp com um teste prático?',
    terms: ['phishing', 'golpe do Pix', 'autenticação em duas etapas (2FA)', 'gerenciador de senhas', 'passkeys', 'privacidade', 'backup', 'VPN'],
    sources: [
      { title: 'CERT.br: Fascículo Phishing e Outros Golpes', url: 'https://cartilha.cert.br/fasciculos/', publisher: 'CERT.br / NIC.br' },
      { title: 'CISA: Recognizing and Reporting Phishing', url: 'https://www.cisa.gov/secure-our-world/recognize-and-report-phishing', publisher: 'CISA' },
      { title: 'Receita Federal: Orientações sobre e-mails falsos e canais oficiais', url: 'https://www.gov.br/receitafederal', publisher: 'Receita Federal' },
    ],
  },
  {
    num: 28,
    slug: 'sobrenomes-que-mudam-de-grafia-como-seguir-a-pista-mesmo-assim',
    file: 'docs/artigos/028-sobrenomes-que-mudam-de-grafia.md',
    publishedAt: '2025-03-05T12:00:00.000Z',
    metaTitle: 'Sobrenomes que mudam de grafia | PratiGuide',
    metaDescription: 'Veja por que sobrenomes variam em certidões antigas e use fonética, curingas e busca pelos pais para seguir a pista sem travar.',
    targetQuestion: 'Como continuar a pesquisa genealógica quando o sobrenome muda de grafia?',
    terms: ['árvore genealógica', 'FamilySearch', 'homônimo', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'ancestral'],
    sources: [
      { title: 'FamilySearch Research Wiki: Nomes pessoais e Paleografia no Brasil', url: 'https://www.familysearch.org/pt/wiki/Brasil_Genealogia', publisher: 'FamilySearch' },
      { title: 'Planalto: Lei nº 6.015/1973 (Lei de Registros Públicos)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l6015compilada.htm', publisher: 'Governo Federal' },
      { title: 'Museu da Imigração de SP: Acervo Digital de Listas de Bordo', url: 'https://museudaimigracao.org.br/acervodigital', publisher: 'Museu da Imigração' },
    ],
  },
  {
    num: 29,
    slug: 'tomada-sem-energia-em-um-comodo-so-disjuntor-dr-e-quando-chamar',
    file: 'docs/artigos/029-tomada-sem-energia-em-um-comodo-so.md',
    publishedAt: '2025-03-07T12:00:00.000Z',
    metaTitle: 'Tomada sem energia em um cômodo só | PratiGuide',
    metaDescription: 'Diagnostique com segurança disjuntor parcial, dispositivo DR e tomadas sem energia em um cômodo só, e saiba quando chamar eletricista.',
    targetQuestion: 'O que verificar com segurança quando apenas um cômodo fica sem energia nas tomadas?',
    terms: ['disjuntor', 'quadro de luz', 'segurança no reparo', 'manutenção preventiva', 'ferramentas básicas', 'vedação', 'registro de água', 'sifão'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Diagnóstico seguro em 5 passos antes de abrir qualquer tomada',
      items: [
        { title: 'Passo 1: Testar o aparelho em outro cômodo', description: 'Confirme que o problema está na tomada e não no aparelho plugado.' },
        { title: 'Passo 2: Mapear exatamente o que parou', description: 'Veja se caiu 1 tomada, todas do cômodo ou também a iluminação.' },
        { title: 'Passo 3: Conferir disjuntores e DR no quadro de luz', description: 'Procure alavancas abaixadas ou paradas no meio do curso.' },
        { title: 'Passo 4: Desplugar cargas pesadas e rearmar corretamente', description: 'Empurre a alavanca até OFF primeiro e só depois suba para ON.' },
        { title: 'Passo 5: Parar imediatamente se cair de novo', description: 'Desarme imediato ou cheiro de queimado exige eletricista habilitado.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 5410: Instalações Elétricas de Baixa Tensão', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Guias de Segurança Elétrica Residencial', url: 'https://abracopel.org/', publisher: 'Abracopel' },
      { title: 'Schneider Electric: Guia de Disjuntores e Dispositivos DR', url: 'https://www.se.com/br/pt/', publisher: 'Schneider Electric' },
    ],
  },
  {
    num: 30,
    slug: 'comprar-a-primeira-colonia-como-avaliar-um-enxame-forte-e-legalizado',
    file: 'docs/artigos/030-comprar-a-primeira-colonia.md',
    publishedAt: '2025-03-09T12:00:00.000Z',
    metaTitle: 'Comprar a primeira colônia legalizada | PratiGuide',
    metaDescription: 'Checklist de 7 pontos para avaliar um enxame forte de abelhas sem ferrão, entender a CONAMA 496/2020 e transportar com segurança.',
    targetQuestion: 'Como avaliar se a primeira colônia de abelhas sem ferrão é forte e legalizada?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'CONAMA: Resolução nº 496/2020 (Meliponicultura)', url: 'https://www.in.gov.br/en/web/dou/-/resolucao-conama-n-496-de-19-de-agosto-de-2020-273215880', publisher: 'CONAMA / DOU' },
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'ICMBio / MMA: Espécies de abelhas nativas por região', url: 'https://www.gov.br/icmbio', publisher: 'ICMBio' },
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
