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
    num: 73,
    slug: 'vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce',
    file: 'docs/artigos/073-vaultwarden-cofre-de-senhas-familia.md',
    publishedAt: '2025-06-18T12:00:00.000Z',
    metaTitle: 'Vaultwarden: cofre de senhas em casa | PratiGuide',
    metaDescription: 'Instale o Vaultwarden via Docker com HTTPS válido, conecte os apps oficiais do Bitwarden da família, trave cadastros públicos e automatize backup SQLite.',
    targetQuestion: 'Como hospedar o Vaultwarden em casa com segurança para compartilhar senhas com a família?',
    terms: ['homelab', 'self-hosting', 'Docker', 'backup 3-2-1', 'rede local', 'servidor caseiro', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Implantação segura do Vaultwarden em 5 passos',
      items: [
        { title: 'Passo 1: Subir o contêiner Vaultwarden com volume ./vw-data', description: 'Configure DOMAIN em HTTPS e mapeie a porta interna apenas para loopback ou proxy reverso.' },
        { title: 'Passo 2: Configurar certificado HTTPS válido (VPN + DNS interno ou proxy endurecido)', description: 'Apps e extensões do Bitwarden exigem HTTPS para liberar a criptografia local.' },
        { title: 'Passo 3: Criar contas da família, Organização e desativar SIGNUPS_ALLOWED', description: 'Ative 2FA em todas as contas e configure Acesso de Emergência entre adultos de confiança.' },
        { title: 'Passo 4: Conectar os aplicativos oficiais do Bitwarden como Auto-hospedado', description: 'Ative desbloqueio biométrico nos celulares e salve o 2FA do próprio cofre fora dele.' },
        { title: 'Passo 5: Agendar backup consistente do SQLite e testar restauração', description: 'Use sqlite3 .backup + criptografia 3-2-1 e guarde exportação offline de emergência.' },
      ],
    },
    sources: [
      { title: 'Vaultwarden Official GitHub Wiki: Installation, Reverse Proxy and Backups', url: 'https://github.com/dani-garcia/vaultwarden/wiki', publisher: 'Vaultwarden' },
      { title: 'Bitwarden Official Security Whitepaper: End-to-End Encryption Architecture', url: 'https://bitwarden.com/help/bitwarden-security-white-paper/', publisher: 'Bitwarden' },
      { title: 'OWASP Password Storage and Secrets Management Guidelines', url: 'https://owasp.org/', publisher: 'OWASP' },
    ],
  },
  {
    num: 74,
    slug: 'irrigacao-automatica-de-plantas-com-sensor-de-umidade-do-solo',
    file: 'docs/artigos/074-irrigacao-automatica-plantas-umidade.md',
    publishedAt: '2025-06-20T12:00:00.000Z',
    metaTitle: 'Irrigação automática de plantas local | PratiGuide',
    metaDescription: 'Monte irrigação automática local no Home Assistant com sensor capacitivo de umidade, válvula Zigbee ou ESPHome, gotejadores e trava contra vazamento.',
    targetQuestion: 'Como montar irrigação automática local com sensor de umidade do solo sem risco de alagamento?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'Zigbee', 'sensor', 'MQTT', 'Matter', 'Thread'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Irrigação automática segura em 5 passos no Home Assistant',
      items: [
        { title: 'Passo 1: Montar rede de microgotejamento com redutor de pressão', description: 'Meça a vazão real de cada gotejador com um copo em 1 minuto e adicione filtro de malha.' },
        { title: 'Passo 2: Escolher válvula normalmente fechada (Zigbee ou solenoide ESPHome)', description: 'Em varanda sem torneira, use bomba 5V/12V em reservatório com quebra-vácuo anti-sifão.' },
        { title: 'Passo 3: Calibrar o sensor capacitivo em solo 100% seco e solo recém-regado', description: 'Posicione o sensor do lado oposto ao gotejador e defina faixa alvo com histerese.' },
        { title: 'Passo 4: Configurar limite rígido de tempo direto no hardware', description: 'Garanta fechamento automático em poucos minutos mesmo se a rede ou o servidor cair.' },
        { title: 'Passo 5: Agendar regas curtas pela manhã (pulsos) com bloqueio de chuva', description: 'Adicione alerta de bateria baixa e teste manualmente antes de viajar.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Automations and Sensor Templates', url: 'https://www.home-assistant.io/docs/automation/', publisher: 'Home Assistant' },
      { title: 'ESPHome Official Documentation: Sprinkler Controller Component', url: 'https://esphome.io/components/sprinkler.html', publisher: 'ESPHome' },
      { title: 'Embrapa: Microirrigação e manejo eficiente de água em hortas domésticas', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
    ],
  },
  {
    num: 75,
    slug: 'compras-online-seguras-loja-falsa-boleto-falso-e-cartao-virtual',
    file: 'docs/artigos/075-compras-online-seguras.md',
    publishedAt: '2025-06-22T12:00:00.000Z',
    metaTitle: 'Compras online seguras contra golpes | PratiGuide',
    metaDescription: 'Desmascare lojas falsas checando domínio, WHOIS e CNPJ, confira beneficiário de boletos e Pix e proteja suas compras com cartão virtual temporário.',
    targetQuestion: 'Como verificar se uma loja online é verdadeira e pagar com segurança usando cartão virtual?',
    terms: ['golpe do Pix', 'phishing', 'privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'backup', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Checklist de 5 verificações antes de pagar qualquer loja online',
      items: [
        { title: 'Passo 1: Conferir a URL exata e evitar links de anúncios suspeitos', description: 'Cadeado HTTPS não prova honestidade; digite o endereço oficial em aba limpa.' },
        { title: 'Passo 2: Checar idade do domínio no Registro.br/WHOIS e CNPJ na Receita', description: 'Domínio recém-criado prometendo descontos irreais é o principal sinal de golpe.' },
        { title: 'Passo 3: Pesquisar a reputação fora do site (Reclame Aqui e Consumidor.gov)', description: 'Ignore avaliações desenhadas na própria página da loja.' },
        { title: 'Passo 4: Priorizar cartão virtual temporário em vez de Pix à vista', description: 'Permite excluir o número após a compra e contestar fraude no banco.' },
        { title: 'Passo 5: Conferir razão social e CNPJ do recebedor antes de confirmar boleto ou Pix', description: 'Jamais pague se aparecer CPF desconhecido ou empresa sem relação com a compra.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Comércio Eletrônico)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'Registro.br: Consulta WHOIS de Domínios .br', url: 'https://registro.br/tecnologia/ferramentas/whois/', publisher: 'NIC.br / Registro.br' },
      { title: 'Consumidor.gov.br e Decreto nº 7.962/2013 (Comércio Eletrônico)', url: 'https://www.consumidor.gov.br/', publisher: 'Senacon' },
      { title: 'Banco Central do Brasil: Mecanismo Especial de Devolução (MED) do Pix', url: 'https://www.bcb.gov.br/', publisher: 'Banco Central do Brasil' },
    ],
  },
  {
    num: 76,
    slug: 'digitalizar-fotos-e-documentos-da-familia-sem-danificar-os-originais',
    file: 'docs/artigos/076-digitalizar-fotos-e-documentos-familia.md',
    publishedAt: '2025-06-25T12:00:00.000Z',
    metaTitle: 'Digitalizar fotos e documentos antigos | PratiGuide',
    metaDescription: 'Escaneie fotos e certidões antigas em 600 DPI e 24 bits sem estragar originais, saiba lidar com álbuns colados e fotografe peças frágeis sem reflexo.',
    targetQuestion: 'Qual resolução, equipamento e cuidado usar para digitalizar fotos e documentos antigos sem danificá-los?',
    terms: ['árvore genealógica', 'ancestral', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'FamilySearch', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Fluxo de digitalização segura em 5 passos para acervos familiares',
      items: [
        { title: 'Passo 1: Preparar mãos limpas e vidro seco (nunca usar puxador automático ADF)', description: 'Remova poeira solta apenas com pera sopradora ou pincel macio seco.' },
        { title: 'Passo 2: Configurar 600 DPI para fotos (1.200 DPI miniaturas) e 300-400 DPI documentos', description: 'Escanear sempre em Cor 24 bits preserva carimbos, tinta antiga e notas a lápis.' },
        { title: 'Passo 3: Desligar retoques automáticos e digitalizar frente e verso', description: 'Salve arquivos mestres sem perda (TIFF ou PNG) incluindo pequena margem das bordas.' },
        { title: 'Passo 4: Usar tripé com luz lateral a 45° e sem flash para álbuns colados', description: 'Nunca arranque fotos travadas em álbuns magnéticos nem descolar fotos grudadas em vidro.' },
        { title: 'Passo 5: Guardar originais em caixas secas sem PVC e aplicar backup 3-2-1', description: 'Mantenha originais longe de umidade e luz direta e copie o acervo digital para dois destinos extras.' },
      ],
    },
    sources: [
      { title: 'Arquivo Nacional (Brasil): Recomendações CONARQ para Digitalização de Documentos', url: 'https://www.gov.br/conarq/', publisher: 'CONARQ / Arquivo Nacional' },
      { title: 'FADGI: Technical Guidelines for Digitizing Cultural Heritage Materials', url: 'https://www.digitizationguidelines.gov/', publisher: 'FADGI' },
      { title: 'Library of Congress: Personal Archiving and Preserving Digital Photographs', url: 'https://www.loc.gov/preservation/digital/', publisher: 'Library of Congress' },
    ],
  },
  {
    num: 77,
    slug: 'ralo-entupido-e-agua-voltando-solucoes-caseiras-e-o-limite-do-faca',
    file: 'docs/artigos/077-ralo-entupido-e-agua-voltando.md',
    publishedAt: '2025-06-27T12:00:00.000Z',
    metaTitle: 'Ralo entupido e água voltando em casa | PratiGuide',
    metaDescription: 'Desentupa ralos com limpeza da caixa sifonada, desentupidor e sonda manual sem usar soda cáustica, e reconheça quando o problema exige profissional.',
    targetQuestion: 'Como desentupir ralo em casa com segurança e quando chamar um encanador ou desentupidora?',
    terms: ['sifão', 'manutenção preventiva', 'ferramentas básicas', 'segurança no reparo', 'vedação', 'registro de água', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Sequência segura em 5 passos para resolver ralo entupido',
      items: [
        { title: 'Passo 1: Diagnosticar se o entupimento é isolado ou em vários pontos', description: 'Água voltando pelo vaso ou em dois ralos ao mesmo tempo pede encanador ou condomínio.' },
        { title: 'Passo 2: Abrir a grelha e limpar manualmente a caixa sifonada com luvas', description: 'Retire cabelos e sabonete para o lixo e encaixe o copo sifonado firme para vedar o cheiro.' },
        { title: 'Passo 3: Aplicar desentupidor de borracha com lâmina de água', description: 'Tampe ralos ou ladrões vizinhos com pano úmido para não perder pressão.' },
        { title: 'Passo 4: Passar cabo desentupidor (sonda mola) na saída da caixa ou limpar sifão/caixa de gordura', description: 'Evite soda cáustica e água fervendo a 100 °C em canos de PVC.' },
        { title: 'Passo 5: Parar e chamar técnico se a sonda travar duro ou o esgoto retornar', description: 'Instale telinhas protetoras e nunca despeje óleo na pia para prevenir novos bloqueios.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 8160: Sistemas prediais de esgoto sanitário', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Tigre Brasil: Manual Técnico de Instalações Prediais de Esgoto em PVC', url: 'https://www.tigre.com.br/', publisher: 'Tigre' },
      { title: 'Sabesp: Descarte correto de óleo e manutenção de caixa de gordura', url: 'https://www.sabesp.com.br/', publisher: 'Sabesp' },
    ],
  },
  {
    num: 78,
    slug: 'potes-de-mel-e-de-polen-como-as-abelhas-organizam-a-caixa-por-dentro',
    file: 'docs/artigos/078-potes-de-mel-e-de-polen.md',
    publishedAt: '2025-06-29T12:00:00.000Z',
    metaTitle: 'Potes de mel e pólen na caixa racional | PratiGuide',
    metaDescription: 'Aprenda a diferenciar potes de mel, potes de pólen (samburá), invólucro e área de cria na caixa racional para manejar abelhas sem ferrão com segurança.',
    targetQuestion: 'Como diferenciar potes de mel e potes de pólen dentro da caixa racional de abelhas sem ferrão?',
    terms: ['caixa racional', 'colônia', 'abelha sem ferrão', 'meliponicultura', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Nogueira-Neto, Paulo: Vida e Criação de Abelhas Indígenas sem Ferrão', url: 'https://www.ib.usp.br/abelhas/', publisher: 'IB-USP / Nogueirapis' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Arquitetura dos ninhos', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
