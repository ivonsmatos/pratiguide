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
    num: 115,
    slug: 'home-assistant-server-em-mini-pc-instalacao-local-do-zero',
    file: 'docs/artigos/115-home-assistant-server-mini-pc-instalacao-local.md',
    publishedAt: '2025-09-24T12:00:00.000Z',
    metaTitle: 'Home Assistant em mini PC: guia do zero | PratiGuide',
    metaDescription: 'Instale Home Assistant OS (HAOS) em um mini PC x86-64 com SSD ou VM no Proxmox VE, configure UEFI, IP fixo, backup automático e acesso remoto seguro.',
    targetQuestion: 'Como instalar o Home Assistant Server localmente em um mini PC do zero sem depender de cartão SD?',
    terms: ['Home Assistant', 'homelab', 'servidor caseiro', 'self-hosting', 'Docker', 'backup 3-2-1', 'rede local', 'coordenador Zigbee'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Instalação do Home Assistant OS em mini PC em 5 passos',
      items: [
        { title: 'Passo 1: Configurar UEFI, desativar Secure Boot e ativar Power On na BIOS', description: 'Garante boot limpo do HAOS e religamento automático após queda de energia.' },
        { title: 'Passo 2: Iniciar o mini PC via pendrive Ubuntu Live (Try Ubuntu)', description: 'Permite gravar a imagem oficial diretamente no SSD interno sem desmontar a máquina.' },
        { title: 'Passo 3: Restaurar a imagem haos_generic-x86-64 no SSD pelo app Discos', description: 'Escreve o sistema completo em poucos minutos no disco interno.' },
        { title: 'Passo 4: Reiniciar sem o pendrive e concluir o onboarding em :8123', description: 'Acesse pelo navegador na mesma rede e crie usuário com senha forte.' },
        { title: 'Passo 5: Fixar IP no roteador, agendar backup externo e ativar Tailscale', description: 'Mantém estabilidade diária, recuperação garantida e acesso seguro no 4G/5G.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Generic x86-64 Installation', url: 'https://www.home-assistant.io/installation/generic-x86-64', publisher: 'Home Assistant' },
      { title: 'Home Assistant Official Documentation: OS Backups and Common Tasks', url: 'https://www.home-assistant.io/common-tasks/os/', publisher: 'Home Assistant' },
      { title: 'Proxmox VE Official Documentation: Virtual Machines and USB Passthrough', url: 'https://pve.proxmox.com/pve-docs/', publisher: 'Proxmox' },
    ],
  },
  {
    num: 116,
    slug: 'rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem',
    file: 'docs/artigos/116-rotina-bom-dia-boa-noite-local-sem-nuvem.md',
    publishedAt: '2025-09-26T12:00:00.000Z',
    metaTitle: 'Bom dia e boa noite local no Home Assistant | PratiGuide',
    metaDescription: 'Crie rotinas de bom dia e boa noite 100% locais no Home Assistant com botão Zigbee, despertador do celular, modo noturno suave e checagem de portas.',
    targetQuestion: 'Como criar rotinas de bom dia e boa noite 100% locais no Home Assistant sem depender de assistente de voz na nuvem?',
    terms: ['Home Assistant', 'automação local', 'casa inteligente sem nuvem', 'Zigbee', 'Matter', 'Thread', 'coordenador Zigbee'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Montando Bom Dia e Boa Noite locais em 4 blocos',
      items: [
        { title: 'Passo 1: Definir gatilho silencioso na cabeceira (botão Zigbee ou duplo clique)', description: 'Aciona a rotina em menos de 0,2s sem precisar falar alto no quarto.' },
        { title: 'Passo 2: Agrupar entidades desligáveis e ativar modo noturno suave (10%)', description: 'Apaga a casa preservando geladeira e rede, deixando corredor suave de madrugada.' },
        { title: 'Passo 3: Checar portas, janelas e garagem automaticamente ao dormir', description: 'Envia alerta silencioso apenas se algum ponto ficou aberto por engano.' },
        { title: 'Passo 4: Vincular o Bom Dia ao Workday (feriados BR) ou sensor de presença', description: 'Evita disparar luzes ou cortinas em fins de semana, feriados ou férias.' },
      ],
    },
    sources: [
      { title: 'Home Assistant Official Documentation: Workday Integration', url: 'https://www.home-assistant.io/integrations/workday/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Companion App Docs: Next Alarm and Device Sensors', url: 'https://companion.home-assistant.io/docs/core/sensors/', publisher: 'Home Assistant' },
      { title: 'Home Assistant Official Documentation: Local Assist Voice Control', url: 'https://www.home-assistant.io/voice_control/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 117,
    slug: 'rastreadores-e-airtag-usados-contra-voce-como-detectar-no-android-e',
    file: 'docs/artigos/117-rastreadores-airtag-como-detectar-android-iphone.md',
    publishedAt: '2025-09-28T12:00:00.000Z',
    metaTitle: 'Detectar AirTag e rastreador oculto | PratiGuide',
    metaDescription: 'Aprenda a ativar alertas e fazer varredura de AirTag e rastreadores desconhecidos no Android e iPhone, registrar provas por NFC e desativar com segurança.',
    targetQuestion: 'Como detectar AirTag e rastreadores Bluetooth desconhecidos no Android e no iPhone e o que fazer ao encontrar um?',
    terms: ['privacidade', 'autenticação em duas etapas (2FA)', 'phishing', 'backup', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'O que fazer ao suspeitar ou encontrar um rastreador desconhecido',
      items: [
        { title: 'Passo 1: Manter Bluetooth, localização e alertas nativos ligados', description: 'Ative Alertas de rastreador desconhecido (Android) e Notificações de Rastreamento (iOS 17.5+).' },
        { title: 'Passo 2: Rodar varredura manual e tocar o som do objeto', description: 'Use Verificar agora no Android ou AirGuard para checar também SmartTags e modelos BLE.' },
        { title: 'Passo 3: Ir para local seguro se houver risco físico real', description: 'Em caso de suspeita de perseguição, não vá para casa; procure local movimentado ou delegacia.' },
        { title: 'Passo 4: Registrar provas (prints do trajeto e número de série via NFC)', description: 'Encoste o celular no lado branco do AirTag para capturar o serial vinculado ao dono.' },
        { title: 'Passo 5: Remover a bateria e guardar o objeto como evidência', description: 'Interrompe o rastreamento na hora e preserva a prova para eventual Boletim de Ocorrência.' },
      ],
    },
    sources: [
      { title: 'Apple Support: O que fazer ao receber alerta de AirTag ou acessório desconhecido', url: 'https://support.apple.com/pt-br/119874', publisher: 'Apple' },
      { title: 'Google Support: Encontrar rastreadores desconhecidos no Android', url: 'https://support.google.com/android/answer/13658562?hl=pt-BR', publisher: 'Google' },
      { title: 'IETF DULT Specification: Detecting Unwanted Location Trackers', url: 'https://datatracker.ietf.org/doc/draft-detecting-unwanted-location-trackers/', publisher: 'IETF / Apple & Google' },
      { title: 'Lei nº 14.132/2021: Crime de Perseguição (Stalking) no Código Penal Brasileiro', url: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14132.htm', publisher: 'Planalto / Brasil' },
    ],
  },
  {
    num: 118,
    slug: 'dna-genealogico-o-que-o-teste-mostra-o-que-nao-mostra-e-privacidade',
    file: 'docs/artigos/118-dna-genealogico-o-que-mostra-e-privacidade.md',
    publishedAt: '2025-10-01T12:00:00.000Z',
    metaTitle: 'DNA genealógico: limites e privacidade | PratiGuide',
    metaDescription: 'Entenda o que o teste de DNA autossômico, Y-DNA e mtDNA realmente comprova na genealogia (centimorgans), o que é mito e como proteger seus dados na LGPD.',
    targetQuestion: 'O que um teste de DNA genealógico realmente mostra, quais são seus limites e que cuidados de privacidade tomar?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'privacidade', 'homônimo'],
    sources: [
      { title: 'ISOGG Wiki: Autosomal DNA, Centimorgans and Genetic Privacy', url: 'https://isogg.org/wiki/Wiki_Welcome_Page', publisher: 'ISOGG' },
      { title: 'DNA Painter: Shared cM Project v4 Reference Tool', url: 'https://dnapainter.com/tools/sharedcmv4', publisher: 'DNA Painter' },
      { title: 'LGPD (Lei nº 13.709/2018): Proteção de Dados Pessoais Sensíveis e Genéticos', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm', publisher: 'Planalto / Brasil' },
      { title: 'FamilySearch Research Wiki: Guia de DNA para Genealogia', url: 'https://www.familysearch.org/pt/wiki/', publisher: 'FamilySearch' },
    ],
  },
  {
    num: 119,
    slug: 'ferramentas-basicas-para-casa-kit-enxuto-de-15-itens-que-resolve',
    file: 'docs/artigos/119-ferramentas-basicas-casa-kit-enxuto-15-itens.md',
    publishedAt: '2025-10-03T12:00:00.000Z',
    metaTitle: 'Kit enxuto de 15 ferramentas para casa | PratiGuide',
    metaDescription: 'Monte um kit enxuto de 15 ferramentas básicas (Cr-V e isoladas) + 8 consumíveis que resolvem 90% dos reparos da casa sem cair em maletas baratas ruins.',
    targetQuestion: 'Quais são as 15 ferramentas básicas essenciais para montar um kit enxuto e durável de manutenção doméstica?',
    terms: ['ferramentas básicas', 'manutenção preventiva', 'segurança no reparo', 'vedação', 'quadro de luz', 'disjuntor', 'sifão'],
    sources: [
      { title: 'ABNT NBR 9699: Ferramentas Manuais Isoladas até 1000 V', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Abracopel: Ferramental Isolado e Segurança em Reparos Domésticos', url: 'https://abracopel.org/', publisher: 'Abracopel' },
      { title: 'Inmetro: Segurança em Ferramentas Elétricas Portáteis', url: 'https://www.gov.br/inmetro/', publisher: 'Inmetro' },
    ],
  },
  {
    num: 120,
    slug: 'enxameacao-e-captura-com-caixa-isca-epoca-isca-e-etica-na-captura',
    file: 'docs/artigos/120-enxameacao-captura-caixa-isca-abelhas-sem-ferrao.md',
    publishedAt: '2025-10-05T12:00:00.000Z',
    metaTitle: 'Captura com caixa-isca de abelha nativa | PratiGuide',
    metaDescription: 'Aprenda a montar e instalar ninho-isca para abelhas sem ferrão na época certa com atrativo natural, respeitando a CONAMA 496/2020 e a ética ambiental.',
    targetQuestion: 'Como fazer captura ética de abelhas sem ferrão com ninho-isca ou caixa-isca respeitando época, atrativo e legislação?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'caixa racional', 'meliponário', 'jataí', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Montagem e instalação ética do ninho-isca em 5 passos',
      items: [
        { title: 'Passo 1: Escolher garrafa PET limpa (2 L jataí / 5 L maiores) com microfuros no fundo', description: 'Evita acúmulo de condensação sem deixar entrar luz nem forídeos.' },
        { title: 'Passo 2: Banhar o interior com atrativo de própolis/cera e evaporar o álcool', description: 'Deixe secar à sombra por 12 a 24h até sumir o odor forte de álcool.' },
        { title: 'Passo 3: Isolar com papelão/jornal, vedar 100% da luz com plástico preto e fixar joelho 20 mm', description: 'Protege contra calor excessivo e chuva no bico de entrada.' },
        { title: 'Passo 4: Instalar na sombra (primavera/verão) apenas em áreas permitidas', description: 'Nunca coloque em Unidades de Conservação nem abandone plástico na natureza.' },
        { title: 'Passo 5: Aguardar 45 a 60 dias pós-captura antes de recolher à noite e transferir', description: 'Garante discos maduros e reservas antes da mudança para a caixa racional.' },
      ],
    },
    sources: [
      { title: 'CONAMA: Resolução nº 496/2020 (Manejo Sustentável de Abelhas Nativas sem Ferrão)', url: 'https://conama.mma.gov.br/', publisher: 'CONAMA / MMA' },
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'A.B.E.L.H.A.: Boas Práticas na Captura Ética com Ninhos-Isca', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
