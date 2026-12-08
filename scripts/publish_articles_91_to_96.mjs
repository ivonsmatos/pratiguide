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
    num: 91,
    slug: 'ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio',
    file: 'docs/artigos/091-ssd-ou-hdd-no-nas.md',
    publishedAt: '2025-07-30T12:00:00.000Z',
    metaTitle: 'SSD ou HDD no NAS: onde cada um rende | PratiGuide',
    metaDescription: 'Compare SSD e HDD CMR no NAS doméstico: onde o SSD acelera Docker, bancos e Immich, onde o HDD vence em terabytes e por que evitar SMR e cache sem necessidade.',
    targetQuestion: 'Quando usar SSD ou HDD no NAS caseiro para ter mais desempenho sem desperdiçar dinheiro?',
    terms: ['NAS', 'RAID', 'homelab', 'Docker', 'self-hosting', 'backup 3-2-1', 'rede local', 'servidor caseiro'],
    sources: [
      { title: 'TrueNAS Documentation: ZFS Storage Pools, SSD vs HDD and Cache Design', url: 'https://www.truenas.com/docs/', publisher: 'TrueNAS' },
      { title: 'Western Digital and Seagate: Technical Datasheets (CMR vs SMR for NAS)', url: 'https://www.westerndigital.com/', publisher: 'Western Digital / Seagate' },
      { title: 'Backblaze Drive Stats: Reliability Reports for HDD and SSD Storage', url: 'https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data', publisher: 'Backblaze' },
    ],
  },
  {
    num: 92,
    slug: 'campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a',
    file: 'docs/artigos/092-campainha-com-video-local.md',
    publishedAt: '2025-08-01T12:00:00.000Z',
    metaTitle: 'Campainha com vídeo local sem nuvem | PratiGuide',
    metaDescription: 'Escolha e instale uma campainha com vídeo 100% local (PoE ou Wi-Fi com RTSP/ONVIF) no Home Assistant, com snapshot no celular e gravação sem mensalidade.',
    targetQuestion: 'Como escolher e configurar uma campainha com vídeo local sem depender de nuvem ou assinatura mensal?',
    terms: ['automação local', 'sem nuvem', 'Home Assistant', 'sensor', 'Zigbee', 'MQTT', 'Matter', 'Thread'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Implantação segura de campainha com vídeo local em 5 passos',
      items: [
        { title: 'Passo 1: Escolher modelo com RTSP/ONVIF local e alimentação cabeada (PoE ou 12-24 V)', description: 'Priorize PoE ou fios de baixa tensão para resposta instantânea e gravação 24h.' },
        { title: 'Passo 2: Posicionar a 1,20-1,35 m com cunha angular e máscaras de privacidade', description: 'Evite invadir portas de vizinhos em condomínios e proteja o cabo dentro da parede.' },
        { title: 'Passo 3: Fixar IP, ativar RTSP/ONVIF e desativar P2P/nuvem do fabricante', description: 'Isole a câmera em VLAN ou bloqueie acesso direto à internet pelo roteador.' },
        { title: 'Passo 4: Integrar no Home Assistant com microSD High Endurance + Frigate/NAS', description: 'Garanta gravação redundante dentro de casa caso a campainha seja danificada.' },
        { title: 'Passo 5: Criar notificação instantânea com foto e modo silencioso noturno', description: 'Acione luz da varanda à noite e receba snapshot clicável no celular via VPN.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Reolink Local Integration and Cameras', url: 'https://www.home-assistant.io/integrations/reolink/', publisher: 'Home Assistant' },
      { title: 'Frigate NVR Official Documentation: Local Object Detection and RTSP Recording', url: 'https://docs.frigate.video/', publisher: 'Frigate NVR' },
      { title: 'go2rtc Official Documentation: Local WebRTC and Two-Way Audio Streaming', url: 'https://github.com/AlexxIT/go2rtc', publisher: 'go2rtc' },
    ],
  },
  {
    num: 93,
    slug: 'e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao',
    file: 'docs/artigos/093-e-mail-principal-conta-de-recuperacao.md',
    publishedAt: '2025-08-03T12:00:00.000Z',
    metaTitle: 'Como blindar seu e-mail principal | PratiGuide',
    metaDescription: 'Proteja a conta de e-mail que recupera seus bancos e Gov.br: senha exclusiva, 2FA sem SMS (app/chave/Passkey), códigos impressos e auditoria de filtros.',
    targetQuestion: 'Como blindar a conta de e-mail principal que serve de recuperação para bancos, Gov.br e redes sociais?',
    terms: ['autenticação em duas etapas (2FA)', 'passkeys', 'gerenciador de senhas', 'privacidade', 'phishing', 'backup', 'golpe do Pix', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Blindagem do e-mail principal em 5 passos de 15 minutos',
      items: [
        { title: 'Passo 1: Definir senha longa exclusiva no gerenciador de senhas', description: 'Nunca reutilize a senha do e-mail principal em nenhum outro cadastro.' },
        { title: 'Passo 2: Ativar 2FA sem depender de SMS (App Autenticador, Passkey ou 2 chaves FIDO2)', description: 'Elimina o risco de SIM swap e phishing simples de códigos SMS.' },
        { title: 'Passo 3: Imprimir os 10 códigos de reserva e guardar fora do celular', description: 'Impede ficar trancado fora da conta se perder ou quebrar o smartphone.' },
        { title: 'Passo 4: Auditar telefones de recuperação, sessões e filtros de encaminhamento', description: 'Confirme que nenhum invasor criou regras ocultas encaminhando e-mails bancários.' },
        { title: 'Passo 5: Separar e-mail cotidiano de um e-mail cofre fora do celular da rua', description: 'Deixe o endereço que recupera bancos e Gov.br logado apenas em casa.' },
      ],
    },
    sources: [
      { title: 'Google Safety Center: Account Security Checkup and Advanced Protection Program', url: 'https://landing.google.com/advancedprotection/', publisher: 'Google' },
      { title: 'Microsoft Security: Protect Your Microsoft Account and Audit Forwarding Rules', url: 'https://support.microsoft.com/account-billing', publisher: 'Microsoft' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Contas e 2FA)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 94,
    slug: 'testamentos-e-inventarios-o-que-revelam-sobre-bens-filhos-e-conflitos',
    file: 'docs/artigos/094-testamentos-e-inventarios-genealogia.md',
    publishedAt: '2025-08-06T12:00:00.000Z',
    metaTitle: 'Testamentos e inventários na genealogia | PratiGuide',
    metaDescription: 'Saiba onde achar inventários e testamentos antigos no Brasil, quais 5 peças ler primeiro e como descobrir todos os filhos, genros, bens e naturalidades.',
    targetQuestion: 'Onde encontrar testamentos e inventários antigos no Brasil e quais informações genealógicas eles revelam?',
    terms: ['árvore genealógica', 'ancestral', 'certidão de óbito', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'homônimo'],
    sources: [
      { title: 'Arquivo Nacional (Brasil): Guia de Fontes Judiciais e Notariais', url: 'https://www.gov.br/arquivonacional/', publisher: 'Arquivo Nacional' },
      { title: 'Biblioteca Nacional: Hemeroteca Digital Brasileira (Editais de Inventário)', url: 'https://bndigital.bn.gov.br/hemeroteca-digital/', publisher: 'Biblioteca Nacional' },
      { title: 'FamilySearch Research Wiki: Registros de Inventários e Testamentos no Brasil', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 95,
    slug: 'parede-com-trinca-ou-rachadura-qual-e-cosmetica-e-qual-e-sinal-de',
    file: 'docs/artigos/095-parede-com-trinca-ou-rachadura.md',
    publishedAt: '2025-08-08T12:00:00.000Z',
    metaTitle: 'Parede com trinca ou rachadura: alerta | PratiGuide',
    metaDescription: 'Diferencie fissura cosmética, trinca de dilatação e rachadura estrutural, teste em casa se está crescendo e saiba quando reparar ou chamar engenheiro.',
    targetQuestion: 'Como saber se uma trinca ou rachadura na parede é apenas cosmética ou um sinal de alerta estrutural?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'vedação', 'ferramentas básicas', 'registro de água', 'sifão', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Triagem e reparo correto de fissuras cosméticas em 5 passos',
      items: [
        { title: 'Passo 1: Checar os 7 sinais vermelhos estruturais antes de qualquer reparo', description: 'Rachadura atravessando os dois lados, em pilares/vigas ou travando portas exige engenheiro.' },
        { title: 'Passo 2: Monitorar por 30 dias com traços a lápis ou selo testemunha de gesso', description: 'Confirme se a abertura parou de crescer e elimine qualquer umidade ou goteira antes.' },
        { title: 'Passo 3: Abrir a fissura estabilizada levemente em V e remover toda poeira', description: 'Aplique fundo preparador dentro do sulco para garantir aderência real.' },
        { title: 'Passo 4: Preencher com massa ou selante acrílico flexível pintável (+ tela se recorrente)', description: 'Nunca use silicone comum de box em paredes que serão pintadas.' },
        { title: 'Passo 5: Aguardar cura total, nivelar, lixar fino e repintar a parede', description: 'Respeite o tempo de secagem para evitar retração na pintura final.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 15575 e NBR 9575: Desempenho de Edificações e Fissuração', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'IBAPE: Patologias das Construções e Diagnóstico de Fissuras e Trincas', url: 'https://ibape-nacional.com.br/', publisher: 'IBAPE' },
      { title: 'IPT / Ercio Thomaz: Trincas em Edifícios (Causas, Prevenção e Recuperação)', url: 'https://www.ipt.br/', publisher: 'IPT' },
    ],
  },
  {
    num: 96,
    slug: 'meliponario-urbano-regras-bom-convivio-com-vizinhos-e-voo-das-abelhas',
    file: 'docs/artigos/096-meliponario-urbano-regras-vizinhos.md',
    publishedAt: '2025-08-10T12:00:00.000Z',
    metaTitle: 'Meliponário urbano: regras e vizinhos | PratiGuide',
    metaDescription: 'Crie abelhas sem ferrão na cidade em harmonia: escolha espécies dóceis (jataí, mirim, mandaçaia), eleve a linha de voo, siga a CONAMA 496 e conquiste vizinhos.',
    targetQuestion: 'Como montar um meliponário urbano dentro da lei, controlando a linha de voo e mantendo bom convívio com vizinhos?',
    terms: ['meliponário', 'abelha sem ferrão', 'meliponicultura', 'jataí', 'mandaçaia', 'uruçu', 'colônia', 'caixa racional'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Roteiro em 5 passos para um meliponário urbano em harmonia',
      items: [
        { title: 'Passo 1: Escolher espécie dócil nativa da sua região (jataí, mirim ou mandaçaia)', description: 'Nunca crie espécies defensivas (tubuna, arapuá, tataíra) em áreas urbanas densas.' },
        { title: 'Passo 2: Conferir Resolução CONAMA 496/2020, norma estadual e regimento do condomínio', description: 'Adquira sempre enxames de origem legal ou captura nativa permitida.' },
        { title: 'Passo 3: Direcionar a entrada para área livre com barreira de elevação de voo', description: 'Plantas altas ou muro a 1,5 m forçam as abelhas a subir acima de 2,5 m de altura.' },
        { title: 'Passo 4: Conversar previamente com vizinhos e combinar avisos sobre dedetização/fumacê', description: 'Explique a docilidade, o voo inofensivo de machos e a polinização gratuita das flores.' },
        { title: 'Passo 5: Manter caixas limpas, bonitas e suportes livres de água parada da dengue', description: 'Use barreiras secas ou troque água semanalmente e evite superlotação em quintal pequeno.' },
      ],
    },
    sources: [
      { title: 'CONAMA: Resolução nº 496/2020 (Uso e manejo sustentável de abelhas sem ferrão)', url: 'https://www.in.gov.br/', publisher: 'CONAMA / DOU' },
      { title: 'Embrapa: Meliponicultura Urbana e Boas Práticas de Convivência', url: 'https://www.embrapa.br/', publisher: 'Embrapa' },
      { title: 'Associação Brasileira de Estudos das Abelhas (A.B.E.L.H.A.): Abelhas sem Ferrão nas Cidades', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
