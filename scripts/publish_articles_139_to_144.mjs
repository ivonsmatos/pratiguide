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
    num: 139,
    slug: 'unraid-truenas-ou-openmediavault-comparativo-honesto-para-nas-caseiro',
    file: 'docs/artigos/139-unraid-truenas-openmediavault-comparativo-nas.md',
    publishedAt: '2025-11-19T12:00:00.000Z',
    metaTitle: 'Unraid, TrueNAS ou OpenMediaVault: qual usar | PratiGuide',
    metaDescription: 'Comparativo direto entre TrueNAS SCALE (ZFS gratuito), Unraid (discos variados pago) e OpenMediaVault (leve em Debian) para escolher o melhor NAS caseiro.',
    targetQuestion: 'Qual escolher entre Unraid, TrueNAS SCALE e OpenMediaVault para montar um NAS caseiro?',
    terms: ['NAS', 'homelab', 'RAID', 'Docker', 'backup 3-2-1', 'servidor caseiro', 'self-hosting'],
    sources: [
      { title: 'TrueNAS SCALE Official Documentation (Community Edition)', url: 'https://www.truenas.com/docs/scale/', publisher: 'TrueNAS' },
      { title: 'Unraid Official Documentation: Getting Started and Parity Array', url: 'https://docs.unraid.net/', publisher: 'Unraid' },
      { title: 'OpenMediaVault Official Documentation (OMV 7)', url: 'https://docs.openmediavault.org/', publisher: 'OpenMediaVault' },
    ],
  },
  {
    num: 140,
    slug: 'backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo',
    file: 'docs/artigos/140-backup-home-assistant-restaurar-pc-novo.md',
    publishedAt: '2025-11-21T12:00:00.000Z',
    metaTitle: 'Backup do Home Assistant para PC novo | PratiGuide',
    metaDescription: 'Configure backups automáticos criptografados do Home Assistant para NAS/Google Drive, guarde o Emergency Kit e migre toda a automação e Zigbee para um PC novo.',
    targetQuestion: 'Como configurar backups automáticos do Home Assistant e restaurar toda a automação em um PC novo sem perder dispositivos Zigbee?',
    terms: ['Home Assistant', 'backup', 'backup 3-2-1', 'automação local', 'Zigbee', 'coordenador Zigbee', 'NAS'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Migrando o Home Assistant para um PC novo em 4 passos',
      items: [
        { title: 'Passo 1: Gerar backup completo recente e salvar o Emergency Kit', description: 'Guarde o arquivo .tar e a chave de criptografia no gerenciador de senhas antes de desligar a máquina antiga.' },
        { title: 'Passo 2: Gravar HAOS no PC novo, plugar o dongle Zigbee e fixar o mesmo IP', description: 'Atualize a reserva DHCP no roteador para o novo endereço MAC.' },
        { title: 'Passo 3: Clicar em Restaurar a partir de backup na tela inicial (:8123)', description: 'Envie o .tar, cole a chave de emergência e aguarde 5 a 20 min pelo download dos Add-ons.' },
        { title: 'Passo 4: Conferir Zigbee2MQTT/ZHA, apps e destino de backup externo', description: 'Teste 2 luzes e 1 sensor para confirmar 100% da casa restaurada.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Backups, Encryption and Restoration', url: 'https://www.home-assistant.io/common-tasks/os/#backups', publisher: 'Home Assistant' },
      { title: 'Home Assistant Release Notes (2025.1+): Automated Encrypted Backups', url: 'https://www.home-assistant.io/blog/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT Official Documentation: Coordinator Backup and Migration', url: 'https://www.zigbee2mqtt.io/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 141,
    slug: 'documentos-no-celular-rg-cnh-e-exames-com-copia-segura-e-criptografada',
    file: 'docs/artigos/141-documentos-no-celular-rg-cnh-exames-criptografado.md',
    publishedAt: '2025-11-23T12:00:00.000Z',
    metaTitle: 'Documentos no celular com cofre seguro | PratiGuide',
    metaDescription: 'Tire fotos de RG, CNH e exames da galeria aberta do celular: use apps oficiais (CDT/Gov.br) e um cofre criptografado (Bitwarden ou Cryptomator) com backup.',
    targetQuestion: 'Como guardar RG, CNH, passaporte e exames médicos no celular de forma segura e criptografada sem deixá-los expostos na galeria?',
    terms: ['privacidade', 'gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'backup'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Organizando seus documentos no celular com segurança em 5 passos',
      items: [
        { title: 'Passo 1: Validar apps oficiais CDT (CNH Digital), Gov.br (2FA) e Meu SUS Digital', description: 'Garantem validade jurídica offline protegida por biometria.' },
        { title: 'Passo 2: Escolher um cofre criptografado (gerenciador de senhas ou Cryptomator)', description: 'Protege PDFs de exames, passaporte e certidões com senha separada e sincronização.' },
        { title: 'Passo 3: Subir os PDFs no cofre e apagar fotos soltas da galeria e da lixeira', description: 'Remove o alvo mais fácil em caso de furto com tela desbloqueada.' },
        { title: 'Passo 4: Ativar bloqueio imediato do cofre com senha diferente do PIN da tela', description: 'Impede acesso direto mesmo com o aparelho desbloqueado.' },
        { title: 'Passo 5: Preencher apenas alergias, tipo sanguíneo e contatos na Ficha Médica', description: 'Ajuda socorristas na tela bloqueada sem expor CPF nem documentos.' },
      ],
    },
    sources: [
      { title: 'Gov.br / Senatran: Carteira Digital de Trânsito (CDT) e CNH-e', url: 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/carteira-digital-de-transito', publisher: 'Senatran / Gov.br' },
      { title: 'Gov.br: Verificação em Duas Etapas e Segurança da Conta', url: 'https://www.gov.br/governodigital/', publisher: 'Gov.br' },
      { title: 'Cryptomator Official Documentation: Client-Side Cloud Encryption', url: 'https://docs.cryptomator.org/', publisher: 'Cryptomator' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Dispositivos Móveis', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 142,
    slug: 'parei-em-um-ancestral-9-estrategias-para-furar-o-bloqueio-genealogico',
    file: 'docs/artigos/142-parei-em-ancestral-9-estrategias-bloqueio-genealogico.md',
    publishedAt: '2025-11-26T12:00:00.000Z',
    metaTitle: '9 estratégias para bloqueio genealógico | PratiGuide',
    metaDescription: 'Travou em um bisavô na árvore? Aplique 9 estratégias práticas: irmãos, método FAN, município-mãe no IBGE, livros não indexados, inteiro teor e DNA.',
    targetQuestion: 'Quais são as melhores estratégias para superar um bloqueio genealógico quando não encontro mais registros de um ancestral?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'homônimo'],
    sources: [
      { title: 'FamilySearch Research Wiki: Overcoming Research Brick Walls and FAN Club', url: 'https://www.familysearch.org/en/wiki/Overcoming_Research_Brick_Walls', publisher: 'FamilySearch' },
      { title: 'Dana Leeds: The Leeds Method for DNA Clustering', url: 'https://www.danaleeds.com/the-leeds-method/', publisher: 'Dana Leeds' },
      { title: 'IBGE Cidades: Formação Administrativa dos Municípios Brasileiros', url: 'https://cidades.ibge.gov.br/', publisher: 'IBGE' },
    ],
  },
  {
    num: 143,
    slug: 'janela-que-nao-fecha-ou-deixa-vento-entrar-vedacao-e-ajuste-de',
    file: 'docs/artigos/143-janela-nao-fecha-vento-vedacao-ajuste-trincos.md',
    publishedAt: '2025-11-28T12:00:00.000Z',
    metaTitle: 'Janela que não fecha: vedação e trincos | PratiGuide',
    metaDescription: 'Resolva janela que trava, bate com o vento ou deixa frio e poeira entrar: limpe trilhos, regule roldanas e trincos e instale borracha EPDM ou escovinha certa.',
    targetQuestion: 'Como consertar janela que não fecha direito ou deixa vento e água entrar usando ajuste de trincos, roldanas e fita veda-fresta?',
    terms: ['vedação', 'manutenção preventiva', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'ABNT NBR 10821: Esquadrias para Edificações (Estanqueidade e Manutenção)', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'AFEAL: Manual de Uso, Operação e Manutenção de Esquadrias de Alumínio', url: 'https://www.afeal.com.br/', publisher: 'AFEAL' },
    ],
  },
  {
    num: 144,
    slug: 'meliponicultura-com-criancas-e-escolas-observacao-segura-e-educativa',
    file: 'docs/artigos/144-meliponicultura-criancas-escolas-observacao-educativa.md',
    publishedAt: '2025-11-30T12:00:00.000Z',
    metaTitle: 'Meliponicultura com crianças e escolas | PratiGuide',
    metaDescription: 'Guia seguro para projetos de abelhas sem ferrão com crianças e escolas: espécies mansas (jataí, mandaçaia), caixa didática com visor, regras e cuidados.',
    targetQuestion: 'Como fazer observação segura e educativa de abelhas sem ferrão (meliponicultura) com crianças em casa ou em escolas?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'CONAMA: Resolução nº 496/2020 (Meliponicultura e Educação Ambiental)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Anvisa / SBP: Orientação sobre Mel para Menores de 1 Ano', url: 'https://www.gov.br/anvisa/', publisher: 'Anvisa' },
      { title: 'A.B.E.L.H.A.: Materiais Educativos sobre Abelhas Nativas', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
