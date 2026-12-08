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
    num: 109,
    slug: 'acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor',
    file: 'docs/artigos/109-acesso-remoto-seguro-homelab-vpn-tailscale.md',
    publishedAt: '2025-09-10T12:00:00.000Z',
    metaTitle: 'Acesso remoto seguro ao homelab com VPN | PratiGuide',
    metaDescription: 'Configure acesso remoto seguro ao homelab com Tailscale e WireGuard sem abrir portas no roteador, atravesse CGNAT e saiba o que nunca expor.',
    targetQuestion: 'Como configurar acesso remoto seguro ao homelab com VPN e Tailscale sem expor portas perigosas?',
    terms: ['homelab', 'VPN', 'self-hosting', 'servidor caseiro', 'NAS', 'Docker', 'rede local', 'backup 3-2-1'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Acesso remoto seguro com Tailscale em 5 passos',
      items: [
        { title: 'Passo 1: Proteger a conta principal com 2FA ou passkeys', description: 'A segurança da malha VPN começa na conta que controla seus nós.' },
        { title: 'Passo 2: Instalar Tailscale no servidor Linux do homelab', description: 'Cria túnel WireGuard criptografado ponta a ponta sem abrir portas no roteador.' },
        { title: 'Passo 3: Ativar Subnet Router para a LAN doméstica', description: 'Permite abrir Home Assistant, Immich e NAS pelo IP local sem instalar app em cada aparelho.' },
        { title: 'Passo 4: Apontar Pi-hole como DNS e habilitar Exit Node opcional', description: 'Bloqueia rastreadores no 4G/5G e protege o tráfego em Wi-Fi público.' },
        { title: 'Passo 5: Desativar expiração de chave no servidor e testar no 4G/5G', description: 'Valide o acesso com Wi-Fi desligado antes de viajar.' },
      ],
    },
    sources: [
      { title: 'Tailscale Official Documentation: How Tailscale Works and Subnet Routers', url: 'https://tailscale.com/kb/1151/what-is-tailscale', publisher: 'Tailscale' },
      { title: 'WireGuard Official Documentation and Whitepaper', url: 'https://www.wireguard.com/', publisher: 'WireGuard' },
      { title: 'Cloudflare Zero Trust Docs: Cloudflare Tunnel and Access', url: 'https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/', publisher: 'Cloudflare' },
      { title: 'CERT.br / NIC.br: Boas Práticas para Administração Segura de Redes', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 110,
    slug: 'modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis',
    file: 'docs/artigos/110-modo-ferias-simule-presenca-local.md',
    publishedAt: '2025-09-12T12:00:00.000Z',
    metaTitle: 'Modo férias local no Home Assistant | PratiGuide',
    metaDescription: 'Monte um modo férias realista no Home Assistant sem nuvem usando horários aleatórios, Presence Simulation, cortinas, áudio discreto e alertas.',
    targetQuestion: 'Como configurar um modo férias realista no Home Assistant simulando presença com luzes, sons e rotinas variáveis?',
    terms: ['Home Assistant', 'automação local', 'casa inteligente sem nuvem', 'Zigbee', 'Matter', 'Thread', 'coordenador Zigbee'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Montando o Modo Férias local no Home Assistant em 5 passos',
      items: [
        { title: 'Passo 1: Criar o ajudante booleano Modo Férias (input_boolean)', description: 'Centraliza o controle manual de ativação para evitar falsos disparos.' },
        { title: 'Passo 2: Configurar atrasos aleatórios ou Presence Simulation', description: 'Evita horários robóticos repetindo variações naturais após o pôr do sol.' },
        { title: 'Passo 3: Adicionar rádio ou TV discreta no início da noite', description: 'Volume baixo entre 19h e 21h30 sem incomodar vizinhos.' },
        { title: 'Passo 4: Vincular alertas críticos de sensores e desligar standby', description: 'Protege contra vazamentos de água, aberturas de porta e gasto inútil.' },
        { title: 'Passo 5: Testar 2 noites antes da viagem e configurar Power-on Off', description: 'Garante que quedas de luz não deixem lâmpadas acesas de dia.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Automation Triggers and Templates', url: 'https://www.home-assistant.io/docs/automation/trigger/', publisher: 'Home Assistant' },
      { title: 'Presence Simulation Integration for Home Assistant (HACS)', url: 'https://github.com/slashback100/presence_simulation', publisher: 'HACS / Community' },
      { title: 'Zigbee2MQTT Official Documentation: Power-on Behavior', url: 'https://www.zigbee2mqtt.io/', publisher: 'Zigbee2MQTT' },
    ],
  },
  {
    num: 111,
    slug: 'redes-sociais-sem-oversharing-localizacao-rotina-e-fotos-de-criancas',
    file: 'docs/artigos/111-redes-sociais-sem-oversharing-privacidade.md',
    publishedAt: '2025-09-14T12:00:00.000Z',
    metaTitle: 'Redes sociais sem oversharing e riscos | PratiGuide',
    metaDescription: 'Evite oversharing nas redes sociais protegendo localização em tempo real, rotina da casa e fotos de crianças (sharenting) em 5 passos práticos.',
    targetQuestion: 'Como usar redes sociais sem oversharing para proteger localização, rotina familiar e fotos de crianças?',
    terms: ['privacidade', 'autenticação em duas etapas (2FA)', 'golpe do Pix', 'phishing', 'backup', 'gerenciador de senhas'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindagem prática contra oversharing em 5 passos',
      items: [
        { title: 'Passo 1: Fechar contas pessoais e remover seguidores desconhecidos', description: 'Reduz exposição automática de rotina para perfis fakes e estranhos.' },
        { title: 'Passo 2: Usar Amigos Próximos e grupos fechados para família', description: 'Separa público profissional de momentos domésticos e fotos de crianças.' },
        { title: 'Passo 3: Cortar localização nos apps e ativar zona de privacidade no Strava', description: 'Impede vazamento de endereço residencial e metadados EXIF.' },
        { title: 'Passo 4: Ativar aprovação manual de marcações de terceiros', description: 'Controla o que amigos publicam vinculando seu perfil e sua casa.' },
        { title: 'Passo 5: Postar viagens só após o retorno e criar palavra-chave familiar', description: 'Elimina sinal de casa vazia e neutraliza golpes de falso sequestro ou falso filho.' },
      ],
    },
    sources: [
      { title: 'CERT.br / NIC.br: Fascículo de Redes Sociais e Privacidade', url: 'https://cartilha.cert.br/fasciculos/redes-sociais/fasciculo-redes-sociais.pdf', publisher: 'CERT.br / NIC.br' },
      { title: 'SaferNet Brasil: Proteção de Crianças, Adolescentes e Sharenting', url: 'https://new.safernet.org.br/', publisher: 'SaferNet Brasil' },
      { title: 'Estatuto da Criança e do Adolescente (Lei nº 8.069/1990)', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8069.htm', publisher: 'Planalto / Brasil' },
      { title: 'NIC.br / Internet Segura: Boas Práticas em Redes Sociais', url: 'https://internetsegura.br/', publisher: 'NIC.br' },
    ],
  },
  {
    num: 112,
    slug: 'mapas-antigos-e-divisao-de-municipios-quando-a-cidade-some-do-mapa',
    file: 'docs/artigos/112-mapas-antigos-divisao-municipios-genealogia.md',
    publishedAt: '2025-09-17T12:00:00.000Z',
    metaTitle: 'Mapas antigos e municípios na genealogia | PratiGuide',
    metaDescription: 'Descubra como localizar certidões quando a cidade mudou de nome ou era distrito: use Formação Administrativa do IBGE, mapas antigos e paróquias.',
    targetQuestion: 'Como encontrar certidões na genealogia quando a cidade do ancestral mudou de nome ou se desmembrou de outro município?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Como rastrear o município-mãe e o cartório certo em 5 etapas',
      items: [
        { title: 'Passo 1: Extrair o nome exato do lugar no documento mais antigo', description: 'Leia naturalidade, distrito, termo ou fazenda em certidões já obtidas.' },
        { title: 'Passo 2: Consultar a Formação Administrativa no IBGE Cidades', description: 'Identifique ano de emancipação, município-mãe e trocas de nome (1938-1944).' },
        { title: 'Passo 3: Conferir no Catálogo do FamilySearch se havia Cartório de Paz', description: 'Compare os anos dos livros do distrito com os do município-mãe.' },
        { title: 'Passo 4: Cruzar com mapas históricos estaduais e estações ferroviárias', description: 'Verifique cidades vizinhas, rios e paróquias próximas da fazenda na época.' },
        { title: 'Passo 5: Buscar nas divisas e documentar a linhagem territorial', description: 'Registre a correspondência antiga -> atual para acelerar buscas de irmãos e pais.' },
      ],
    },
    sources: [
      { title: 'IBGE Cidades: Formação Administrativa e Histórico dos Municípios', url: 'https://cidades.ibge.gov.br/', publisher: 'IBGE' },
      { title: 'Biblioteca do IBGE: Mapas Históricos e Divisão Territorial do Brasil', url: 'https://biblioteca.ibge.gov.br/', publisher: 'IBGE' },
      { title: 'Biblioteca Nacional Digital: Acervo de Cartografia Histórica', url: 'https://bndigital.bn.gov.br/', publisher: 'Biblioteca Nacional' },
      { title: 'FamilySearch Research Wiki: Geografia Histórica do Brasil', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 113,
    slug: 'quadro-de-luz-organizado-etiquete-disjuntores-e-entenda-o-dr-e-o-dps',
    file: 'docs/artigos/113-quadro-de-luz-organizado-dr-dps.md',
    publishedAt: '2025-09-19T12:00:00.000Z',
    metaTitle: 'Quadro de luz organizado: DR e DPS | PratiGuide',
    metaDescription: 'Aprenda a mapear e etiquetar disjuntores sem abrir fios, testar o botão T do DR, inspecionar a janela do DPS e identificar sinais de perigo elétrico.',
    targetQuestion: 'Como organizar e etiquetar o quadro de luz em casa e qual a diferença entre disjuntor, DR e DPS?',
    terms: ['quadro de luz', 'disjuntor', 'segurança no reparo', 'manutenção preventiva', 'ferramentas básicas'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Mapeamento e verificação segura do quadro de luz em 5 passos',
      items: [
        { title: 'Passo 1: Salvar computadores e fazer o teste com luz natural', description: 'Evita corrupção de arquivos e permite enxergar tudo com clareza.' },
        { title: 'Passo 2: Numerar cada disjuntor na moldura externa', description: 'Identifique o Disjuntor Geral e numere os circuitos da esquerda para a direita.' },
        { title: 'Passo 3: Desligar um circuito por vez e mapear cômodos e tomadas', description: 'Use abajur ou carregador com LED para registrar circuitos compartilhados.' },
        { title: 'Passo 4: Colar legenda limpa na parte interna da tampa do quadro', description: 'Inclua número, descrição clara do circuito, corrente (A) e destaque para DR e Geral.' },
        { title: 'Passo 5: Apertar o botão T do DR e checar a janelinha verde do DPS', description: 'Confirme o desarme imediato do DR e verifique se o DPS não está vermelho.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 5410: Instalações Elétricas de Baixa Tensão', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Cartilhas de Segurança Elétrica Residencial', url: 'https://abracopel.org/', publisher: 'Abracopel' },
      { title: 'Procobre Brasil: Guia de Instalações Elétricas Residenciais (DR e DPS)', url: 'https://procobre.org/pt/', publisher: 'Procobre' },
    ],
  },
  {
    num: 114,
    slug: 'rainha-princesas-e-realeiras-leitura-dos-sinais-dentro-da-caixa',
    file: 'docs/artigos/114-rainha-princesas-realeiras-abelhas-sem-ferrao.md',
    publishedAt: '2025-09-21T12:00:00.000Z',
    metaTitle: 'Rainha, princesas e realeiras na caixa | PratiGuide',
    metaDescription: 'Aprenda a ler postura nova, realeiras (jataí, mirins) e nascimento de princesas em Melipona (mandaçaia, uruçu) sem estressar a colônia.',
    targetQuestion: 'Como identificar sinais de rainha ativa, princesas e realeiras dentro da caixa de abelhas sem ferrão?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Leitura rápida de saúde reprodutiva dentro da caixa em 4 passos',
      items: [
        { title: 'Passo 1: Abrir apenas em dia quente (acima de 22 °C) e sem caçar a rainha', description: 'Evite desmontar o invólucro; foque na leitura dos discos superiores.' },
        { title: 'Passo 2: Checar presença de postura nova e discos concêntricos', description: 'Células novas escuras e construção ativa confirmam rainha fisogástrica saudável.' },
        { title: 'Passo 3: Respeitar a biologia do gênero (com realeira vs. Melipona)', description: 'Jataí e mirins formam realeiras na borda; mandaçaia e uruçu geram princesas em células comuns.' },
        { title: 'Passo 4: Diferenciar orfandade real de diapausa de inverno antes de intervir', description: 'Aguarde o tempo de voo nupcial (15 a 35 dias) ou doe disco maduro na primavera/verão.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'USP / Instituto de Biociências: Biologia Reprodutiva em Meliponini', url: 'https://www.ib.usp.br/', publisher: 'USP' },
      { title: 'Nogueira-Neto, Paulo: Vida e Criação de Abelhas Indígenas sem Ferrão', url: 'https://www.webbee.org.br/', publisher: 'Webbee / USP' },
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
