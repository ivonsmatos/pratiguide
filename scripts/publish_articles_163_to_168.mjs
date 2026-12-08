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
  const clean = (format & 16) !== 0 ? text : text.replace(/\*\*/g, '')
  return { mode: 'normal', text: clean, type: 'text', style: '', detail: 0, format, version: 1 }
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

function isBullet(line) {
  return line.startsWith('- ') || line.startsWith('* ')
}

function parseMarkdownArticle(filePath, config) {
  const raw = readFileSync(filePath, 'utf8')
  if (raw.includes('—')) {
    throw new Error(`Em-dash proibido encontrado em ${filePath}`)
  }

  const titleMatch = raw.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : config.title

  const directMatch = raw.match(/\*\*Resposta direta:\*\*\s*(.+)$/m)
  const directAnswer = directMatch ? directMatch[1].trim().replace(/\*\*/g, '') : ''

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

  const takeawaysRaw =
    sections.get('Pontos-chave') || sections.get('O essencial em quatro pontos') || ''
  const takeaways = takeawaysRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => ({ text: l.replace(/^\d+\.\s+/, '').replace(/\*\*/g, '') }))

  const faqRaw =
    sections.get('Perguntas frequentes (FAQ)') || sections.get('Perguntas frequentes') || ''
  const faqItems = []
  for (const block of faqRaw.split(/\r?\n###\s+/).filter(Boolean)) {
    const cleaned = block.replace(/^###\s+/, '')
    const nl = cleaned.indexOf('\n')
    if (nl === -1) continue
    const question = cleaned.slice(0, nl).trim().replace(/\*\*/g, '')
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
    'Pontos-chave',
    'O essencial em quatro pontos',
    'Perguntas frequentes (FAQ)',
    'Perguntas frequentes',
    'Fontes',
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
      if (line.startsWith('```')) {
        const language = line.slice(3).trim() || 'bash'
        i++
        const codeLines = []
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        if (i < lines.length) i++
        flushRichText()
        contentBlocks.push({
          blockType: 'code',
          language,
          code: codeLines.join('\n').trim(),
        })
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
          const headers = rows[0].map((h) => h.replace(/\*\*/g, ''))
          const listItems = rows.slice(1).map((r) =>
            r
              .map((val, idx) =>
                idx === 0
                  ? `**${val.replace(/\*\*/g, '')}**`
                  : `${headers[idx]}: ${val.replace(/\*\*/g, '')}`,
              )
              .join(' | '),
          )
          currentNodes.push(listNode(listItems, false))
        }
        continue
      }
      if (isBullet(line)) {
        const items = []
        while (i < lines.length && isBullet(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+(?:\[[ xX]\]\s+)?/, ''))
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
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !isBullet(lines[i].trim()) &&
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

  const wordCount = raw.split(/\s+/).filter(Boolean).length
  if (wordCount < 1100) {
    throw new Error(`Artigo #${config.num} curto demais (${wordCount} palavras)`)
  }
  if (!directAnswer || takeaways.length < 3 || faqItems.length < 3) {
    throw new Error(
      `Artigo #${config.num} incompleto: directAnswer=${Boolean(directAnswer)} takeaways=${takeaways.length} faq=${faqItems.length}`,
    )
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
    num: 163,
    slug: 'atualizar-o-homelab-sem-quebrar-tudo-rotina-snapshot-e-rollback',
    file: 'docs/artigos/163-atualizar-homelab-sem-quebrar-rotina-snapshot-rollback.md',
    publishedAt: '2026-01-14T12:00:00.000Z',
    metaTitle: 'Atualizar o homelab sem quebrar tudo | PratiGuide',
    metaDescription: 'Rotina mensal segura para atualizar homelab sem perder serviços: pinning de versões Docker, snapshots Proxmox/ZFS, ordem por risco e rollback limpo.',
    targetQuestion: 'Qual é a rotina mais segura para atualizar containers, VMs e o sistema operacional do homelab usando snapshots e rollback sem quebrar tudo?',
    terms: ['homelab', 'Docker', 'Proxmox VE', 'backup 3-2-1', 'servidor caseiro'],
    sources: [
      { title: 'Proxmox VE Documentation: Snapshots, Backup and System Upgrade', url: 'https://pve.proxmox.com/pve-docs/chapter-pve-upgrade.html', publisher: 'Proxmox Server Solutions' },
      { title: 'OpenZFS Documentation: ZFS Snapshots and Rollbacks', url: 'https://openzfs.github.io/openzfs-docs/man/master/8/zfs-rollback.8.html', publisher: 'OpenZFS' },
      { title: 'Docker Documentation: Compose File Specification', url: 'https://docs.docker.com/compose/', publisher: 'Docker Inc.' },
      { title: 'PostgreSQL Documentation: Upgrading a PostgreSQL Cluster', url: 'https://www.postgresql.org/docs/current/upgrading.html', publisher: 'PostgreSQL' },
    ],
  },
  {
    num: 164,
    slug: 'esphome-para-iniciantes-faca-seu-proprio-sensor-com-esp32',
    file: 'docs/artigos/164-esphome-iniciantes-proprio-sensor-esp32.md',
    publishedAt: '2026-01-16T12:00:00.000Z',
    metaTitle: 'ESPHome para iniciantes com ESP32 | PratiGuide',
    metaDescription: 'Transforme um ESP32 barato em Bluetooth Proxy ou sensor local de temperatura/umidade no Home Assistant usando ESPHome em YAML, sem C++ e sem nuvem.',
    targetQuestion: 'Como começar com ESPHome e ESP32 para criar um sensor local de temperatura/umidade ou Bluetooth Proxy integrado ao Home Assistant sem programar em C++?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'ESPHome Official Documentation: Getting Started', url: 'https://esphome.io/guides/getting_started_hassio.html', publisher: 'Open Home Foundation / ESPHome' },
      { title: 'ESPHome Ready-Made Projects: Bluetooth Proxy Web Installer', url: 'https://esphome.io/projects/?type=bluetooth', publisher: 'ESPHome' },
      { title: 'Espressif Systems: ESP32 Datasheet and GPIO Pin Reference', url: 'https://www.espressif.com/en/products/socs/esp32', publisher: 'Espressif Systems' },
      { title: 'Home Assistant Documentation: ESPHome Native API', url: 'https://www.home-assistant.io/integrations/esphome/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 165,
    slug: 'extensoes-do-navegador-as-uteis-as-espias-e-como-auditar-as-suas',
    file: 'docs/artigos/165-extensoes-navegador-uteis-espias-como-auditar.md',
    publishedAt: '2026-01-18T12:00:00.000Z',
    metaTitle: 'Extensões do navegador: audite as suas | PratiGuide',
    metaDescription: 'Saiba quais extensões realmente ajudam, quais funcionam como espiãs (VPN grátis, cupons, baixadores) e como restringir permissões em 5 minutos.',
    targetQuestion: 'Como identificar extensões de navegador perigosas ou espiãs, quais vale manter instaladas e como auditar e restringir suas permissões?',
    terms: ['privacidade', 'gerenciador de senhas', 'phishing'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Auditando as extensões do seu navegador em 5 passos',
      items: [
        { title: 'Passo 1: Abrir a tela de extensões (chrome://extensions ou about:addons)', description: 'Liste tudo o que está instalado e remova qualquer item que você não usou nos últimos 30 dias.' },
        { title: 'Passo 2: Eliminar categorias campeãs de espionagem', description: 'Remova VPNs grátis, buscadores de cupons desconhecidos, baixadores de vídeo e extensões de Nova Aba.' },
        { title: 'Passo 3: Restringir Acesso a sites para Ao clicar', description: 'Deixe acesso em todos os sites apenas para seu gerenciador de senhas e bloqueador confiável.' },
        { title: 'Passo 4: Desativar extensões no modo anônimo e checar reviews recentes', description: 'Avaliações recentes reclamando de anúncios repentinos indicam extensão vendida para terceiros.' },
        { title: 'Passo 5: Criar um perfil limpo exclusivo para bancos e Gov.br', description: 'Mantém suas sessões financeiras isoladas de qualquer extensão da navegação diária.' },
      ],
    },
    sources: [
      { title: 'Google Chrome Security: Extension Permissions and Site Access Controls', url: 'https://support.google.com/chrome_webstore/answer/2664769', publisher: 'Google' },
      { title: 'Mozilla Support: Assessing the Safety of a Firefox Extension', url: 'https://support.mozilla.org/en-US/kb/tips-assessing-safety-extension', publisher: 'Mozilla' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
      { title: 'uBlock Origin Official Project Repository', url: 'https://github.com/gorhill/uBlock', publisher: 'uBlock Origin' },
    ],
  },
  {
    num: 166,
    slug: 'genealogia-para-criancas-envolva-os-netos-sem-transformar-em-aula',
    file: 'docs/artigos/166-genealogia-para-criancas-envolva-netos-sem-aula.md',
    publishedAt: '2026-01-21T12:00:00.000Z',
    metaTitle: 'Genealogia para crianças e netos | PratiGuide',
    metaDescription: 'Envolva filhos e netos na história da família sem parecer aula: 8 atividades práticas por idade, entrevista relâmpago com avós, mapas e caixa do tempo.',
    targetQuestion: 'Como despertar o interesse de crianças e netos pela história da família e genealogia com atividades curtas e divertidas sem transformar em aula?',
    terms: ['árvore genealógica', 'ancestral', 'FamilySearch'],
    sources: [
      { title: 'Emory University: The Stories That Bind Us (Family Narrative Study)', url: 'https://news.emory.edu/stories/2013/03/esc_family_stories/campus.html', publisher: 'Emory University' },
      { title: 'FamilySearch: Fun Family History Activities for Kids and Families', url: 'https://www.familysearch.org/en/discovery/', publisher: 'FamilySearch' },
      { title: 'National Genealogical Society: Involving Youth in Family History', url: 'https://www.ngsgenealogy.org/', publisher: 'NGS' },
      { title: 'SaferNet Brasil: Proteção da Privacidade de Crianças no Ambiente Digital', url: 'https://www.safernet.org.br/', publisher: 'SaferNet Brasil' },
    ],
  },
  {
    num: 167,
    slug: 'trocar-flexivel-engate-e-valvula-da-pia-antes-que-virem-vazamento',
    file: 'docs/artigos/167-trocar-flexivel-engate-valvula-pia-antes-vazamento.md',
    publishedAt: '2026-01-23T12:00:00.000Z',
    metaTitle: 'Trocar flexível, engate e válvula da pia | PratiGuide',
    metaDescription: 'Troque engates plásticos, flexíveis enferrujados e válvula da pia antes que estoure: escolha inox 304, uso certo do veda-rosca e teste sem vazamento.',
    targetQuestion: 'Como trocar preventivamente o flexível (engate) de água e a válvula de escoamento da pia antes que estourem ou causem vazamento?',
    terms: ['vedação', 'manutenção preventiva', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'ABNT NBR 14878: Ligações Flexíveis para Aparelhos Hidráulicos Sanitários', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'ABNT NBR 5626: Sistemas Prediais de Água Fria e Água Quente', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Deca / Dexco: Manuais Técnicos de Instalação de Metais e Válvulas', url: 'https://www.deca.com.br/', publisher: 'Deca' },
      { title: 'Docol: Guia Técnico de Instalação Hidráulica e Vedação', url: 'https://www.docol.com.br/', publisher: 'Docol' },
    ],
  },
  {
    num: 168,
    slug: 'comprar-mel-de-abelha-nativa-como-reconhecer-origem-e-qualidade',
    file: 'docs/artigos/168-comprar-mel-abelha-nativa-reconhecer-origem-qualidade.md',
    publishedAt: '2026-01-25T12:00:00.000Z',
    metaTitle: 'Comprar mel de abelha nativa de origem | PratiGuide',
    metaDescription: 'Aprenda a reconhecer mel de abelha sem ferrão autêntico (jataí, mandaçaia, uruçu), fugir de fraudes e testes falsos, ler rótulos e conservar direito.',
    targetQuestion: 'Como reconhecer origem, pureza e qualidade ao comprar mel de abelha nativa sem ferrão e como conservar corretamente em casa?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'jataí', 'mandaçaia', 'uruçu'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'MAPA: Selo Arte para Produtos Artesanais de Origem Animal', url: 'https://www.gov.br/agricultura/pt-br/assuntos/producao-animal/selo-arte', publisher: 'MAPA / Gov.br' },
      { title: 'Anvisa: Alerta sobre Consumo de Mel por Menores de 1 Ano', url: 'https://www.gov.br/anvisa/pt-br', publisher: 'Anvisa' },
      { title: 'A.B.E.L.H.A.: Mel de Abelhas Nativas sem Ferrão no Brasil', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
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
