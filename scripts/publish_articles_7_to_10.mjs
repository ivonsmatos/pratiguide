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

// Seed Homelab glossary terms (niche #1) so all 6 niches have full glossary coverage
const homelabGlossary = [
  {
    term: 'homelab',
    en: 'homelab',
    es: 'homelab',
    doNotTranslate: true,
    note: 'Ambiente doméstico de servidores, redes e serviços auto-hospedados usado para aprender, armazenar dados e rodar aplicativos localmente.',
  },
  {
    term: 'NAS',
    en: 'NAS',
    es: 'NAS',
    doNotTranslate: true,
    note: 'Network Attached Storage: servidor dedicado de armazenamento conectado à rede local para centralizar backups, fotos e arquivos da família.',
  },
  {
    term: 'self-hosting',
    en: 'self-hosting',
    es: 'self-hosting',
    doNotTranslate: true,
    note: 'Prática de hospedar serviços digitais (como galeria de fotos, cofre de senhas e automação) em hardware próprio sob seu controle.',
  },
  {
    term: 'Docker',
    en: 'Docker',
    es: 'Docker',
    doNotTranslate: true,
    note: 'Plataforma de containers que empacota aplicativos e dependências de forma isolada, facilitando instalação, atualização e migração.',
  },
  {
    term: 'backup 3-2-1',
    en: '3-2-1 backup',
    es: 'respaldo 3-2-1',
    doNotTranslate: false,
    note: 'Regra de segurança de dados: manter 3 cópias dos arquivos em 2 mídias diferentes, sendo pelo menos 1 cópia guardada fora de casa.',
  },
  {
    term: 'RAID',
    en: 'RAID',
    es: 'RAID',
    doNotTranslate: true,
    note: 'Conjunto redundante de discos físicos que garante continuidade se um disco falhar; aumenta disponibilidade, mas não substitui backup.',
  },
  {
    term: 'rede local',
    en: 'local area network (LAN)',
    es: 'red local (LAN)',
    doNotTranslate: false,
    note: 'Rede interna da residência formada pelo roteador, cabos Ethernet e Wi-Fi que conecta dispositivos sem depender de servidores externos.',
  },
  {
    term: 'servidor caseiro',
    en: 'home server',
    es: 'servidor casero',
    doNotTranslate: false,
    note: 'Computador, notebook reaproveitado ou mini PC dedicado a rodar serviços domésticos continuamente na rede local.',
  },
]

for (const entry of homelabGlossary) {
  const existing = await payload.find({
    collection: 'glossary',
    where: { term: { equals: entry.term } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    await payload.update({
      collection: 'glossary',
      id: existing.docs[0].id,
      data: entry,
      overrideAccess: true,
    })
  } else {
    await payload.create({
      collection: 'glossary',
      data: entry,
      overrideAccess: true,
    })
  }
}

const allGlossary = await payload.find({
  collection: 'glossary',
  limit: 200,
  pagination: false,
  overrideAccess: true,
})
const glossaryIdByTerm = new Map(allGlossary.docs.map((g) => [String(g.term), g.id]))
console.log('GLOSSARY_TOTAL:', allGlossary.totalDocs)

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

function bulletList(items) {
  return {
    type: 'list',
    listType: 'bullet',
    start: 1,
    tag: 'ul',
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
      children,
      direction: null,
    },
  }
}

function parseMarkdownArticle(filePath, config) {
  const md = readFileSync(filePath, 'utf8')
  if (md.includes('—')) {
    throw new Error(`Em-dash encontrado em ${filePath}`)
  }

  const title = md.match(/^#\s+(.+)$/m)[1].trim()
  const slug = md.match(/^Slug PT:\s+(.+)$/m)[1].trim()
  const metaTitle = md.match(/^Meta title \([^)]+\):\s+(.+)$/m)[1].trim()
  const metaDescription = md.match(/^Meta description \([^)]+\):\s+(.+)$/m)[1].trim()

  const sectionChunks = md.split(/^## /m).slice(1)
  const sections = new Map()
  for (const chunk of sectionChunks) {
    const [secTitle, ...rest] = chunk.split(/\r?\n/)
    sections.set(secTitle.trim(), rest.join('\n').trim())
  }

  const directAnswer = sections.get('Resposta direta (DirectAnswer)')
  const takeaways = sections
    .get('Pontos principais (Key takeaways)')
    .split(/\r?\n/)
    .filter((l) => l.startsWith('- '))
    .map((l) => ({ text: l.replace(/^- /, '').trim() }))
  const speakableSummary = sections.get('Resumo falável (TL;DR)')

  const faqItems = sections
    .get('Perguntas frequentes (FAQ)')
    .split(/^### /m)
    .slice(1)
    .map((part) => {
      const [q, ...ans] = part.split(/\r?\n/)
      return { question: q.trim(), answer: ans.join(' ').trim() }
    })

  const skipTitles = new Set([
    'Resposta direta (DirectAnswer)',
    'Pontos principais (Key takeaways)',
    'Resumo falável (TL;DR)',
    'Perguntas frequentes (FAQ)',
    'Fontes oficiais consultadas',
    'Próximo passo',
  ])

  const contentBlocks = []
  let currentNodes = []
  function flushRichText() {
    if (currentNodes.length) {
      contentBlocks.push({ blockType: 'richText', body: richText(currentNodes) })
      currentNodes = []
    }
  }

  for (const [secTitle, secBody] of sections.entries()) {
    if (skipTitles.has(secTitle)) continue
    currentNodes.push(heading(secTitle, 'h2'))
    const lines = secBody.split(/\r?\n/)
    let i = 0
    while (i < lines.length) {
      const line = lines[i].trim()
      if (!line || line.startsWith('![')) {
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
        const headers = tableLines[0].split('|').slice(1, -1).map((c) => c.trim())
        const rows = tableLines.slice(2).map((row) => row.split('|').slice(1, -1).map((c) => c.trim()))
        const formattedRows = rows.map((row) =>
          row.map((cell, idx) => `**${headers[idx]}:** ${cell}`).join(' · '),
        )
        currentNodes.push(bulletList(formattedRows))
        continue
      }
      if (line.startsWith('- ')) {
        const listItems = []
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          listItems.push(lines[i].trim().replace(/^- (?:\[[ xX]\]\s+)?/, ''))
          i++
        }
        currentNodes.push(bulletList(listItems))
        continue
      }
      const paraLines = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('|') &&
        !lines[i].trim().startsWith('- ') &&
        !lines[i].trim().startsWith('![')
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

  const nextStepBody = sections
    .get('Próximo passo')
    .split(/\r?\n---\r?\n/)[0]
    .trim()
  contentBlocks.push({
    blockType: 'richText',
    body: richText([heading('Próximo passo', 'h2'), paragraph(nextStepBody)]),
  })

  return {
    title,
    slug,
    excerpt: metaDescription,
    publishedAt: config.publishedAt,
    lastFactCheckedAt: '2026-12-06',
    hasAffiliateLinks: false,
    entities: idsFor(config.terms),
    content: contentBlocks,
    seo: {
      metaTitle,
      metaDescription,
      noIndex: false,
    },
    answer: {
      targetQuestion: config.targetQuestion,
      directAnswer,
      keyTakeaways: takeaways,
      speakableSummary,
    },
    _status: 'published',
  }
}

const batch = [
  {
    num: 7,
    file: 'docs/artigos/007-mini-pc-ou-pc-antigo-para-homelab.md',
    publishedAt: '2025-01-15T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: mini PC ou PC antigo para homelab?',
    terms: ['homelab', 'NAS', 'self-hosting', 'Docker', 'backup 3-2-1', 'RAID', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo dos 5 passos para escolher entre mini PC e PC antigo',
      items: [
        { title: 'Passo 1: Listar 3 a 5 serviços reais (15 min)', description: 'Defina apenas os aplicativos que você realmente vai usar nos próximos 6 meses antes de escolher hardware.' },
        { title: 'Passo 2: Conferir CPU 64 bits, RAM e virtualização (15 min)', description: 'Valide na BIOS se há suporte a VT-x/AMD-V e ao menos 4 GB a 8 GB de memória RAM com SSD.' },
        { title: 'Passo 3: Medir consumo elétrico e ruído (20 min)', description: 'Calcule os kWh mensais ligados 24h e remova placa de vídeo dedicada antiga sem uso.' },
        { title: 'Passo 4: Decidir entre apps ou NAS multi-disco (15 min)', description: 'Mini PC brilha em containers e economia; gabinete maior vence quando você precisa de várias baias SATA.' },
        { title: 'Passo 5: Testar 30 dias cabeado com backup 3-2-1 (30 dias)', description: 'Valide o uso real em máquina que já existe antes de comprar um mini PC definitivo.' },
      ],
    },
    sources: [
      { title: 'Proxmox VE: System Requirements', url: 'https://www.proxmox.com/en/products/proxmox-virtual-environment/requirements', publisher: 'Proxmox Server Solutions' },
      { title: 'Docker Docs: Install Docker Engine', url: 'https://docs.docker.com/engine/install/', publisher: 'Docker Inc.' },
      { title: 'Debian Installation Guide: Minimum Hardware Requirements', url: 'https://www.debian.org/releases/stable/amd64/ch03s04.en.html', publisher: 'Projeto Debian' },
    ],
  },
  {
    num: 8,
    file: 'docs/artigos/008-home-assistant-para-iniciantes.md',
    publishedAt: '2025-01-17T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: Home Assistant para iniciantes?',
    terms: ['Home Assistant', 'automação local', 'Zigbee', 'Matter', 'Thread', 'Z-Wave', 'coordenador Zigbee', 'casa inteligente sem nuvem'],
    sources: [
      { title: 'Home Assistant: Installation Guides', url: 'https://www.home-assistant.io/installation/', publisher: 'Home Assistant' },
      { title: 'Home Assistant: Onboarding', url: 'https://www.home-assistant.io/getting-started/onboarding/', publisher: 'Home Assistant' },
      { title: 'Home Assistant: Zigbee Home Automation (ZHA)', url: 'https://www.home-assistant.io/integrations/zha/', publisher: 'Home Assistant' },
      { title: 'Home Assistant: Matter Integration', url: 'https://www.home-assistant.io/integrations/matter/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 9,
    file: 'docs/artigos/009-autenticacao-em-duas-etapas.md',
    publishedAt: '2025-01-19T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: autenticação em duas etapas?',
    terms: ['autenticação em duas etapas (2FA)', 'passkeys', 'gerenciador de senhas', 'phishing', 'backup', 'VPN', 'privacidade', 'golpe do Pix'],
    sources: [
      { title: 'CERT.br: Fascículo Autenticação (Cartilha de Segurança)', url: 'https://cartilha.cert.br/fasciculos/autenticacao/fasciculo-autenticacao.pdf', publisher: 'CERT.br / NIC.br' },
      { title: 'Gov.br: O que é a verificação em duas etapas?', url: 'https://acesso.gov.br/faq/segundofatorcadeado.html', publisher: 'Governo Federal' },
      { title: 'Ajuda da Conta do Google: Ativar a verificação em duas etapas', url: 'https://support.google.com/accounts/answer/185839', publisher: 'Google' },
    ],
  },
  {
    num: 10,
    file: 'docs/artigos/010-entreviste-seus-avos-hoje.md',
    publishedAt: '2025-01-22T12:00:00.000Z',
    targetQuestion: 'Como fazer passo a passo: entreviste seus avós hoje?',
    terms: ['árvore genealógica', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'FamilySearch', 'ancestral', 'homônimo'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo dos 5 passos para gravar a entrevista com seus avós hoje',
      items: [
        { title: 'Passo 1: Combinar horário e pedir consentimento (5 min)', description: 'Explique o objetivo afetivo da gravação e combine um momento calmo do dia.' },
        { title: 'Passo 2: Preparar ambiente silencioso e fotos antigas (10 min)', description: 'Desligue TV e rádio, apoie o celular sobre um pano e deixe um álbum sobre a mesa.' },
        { title: 'Passo 3: Testar o gravador em modo avião (5 min)', description: 'Faça uma gravação curta de 10 segundos com data e nome e ouça antes de iniciar.' },
        { title: 'Passo 4: Fazer 6 a 8 perguntas abertas por encontro (30 a 45 min)', description: 'Escute com calma, respeite pausas e evite corrigir datas durante o relato.' },
        { title: 'Passo 5: Renomear o áudio e salvar duas cópias (10 min)', description: 'Use data e nome completo no arquivo e guarde uma cópia fora do celular no mesmo dia.' },
      ],
    },
    sources: [
      { title: 'FGV CPDOC: Acervo e metodologia de História Oral', url: 'https://cpdoc.fgv.br/acervo/historiaoral', publisher: 'Fundação Getulio Vargas' },
      { title: 'FamilySearch: Pesquisa gratuita de registros históricos', url: 'https://www.familysearch.org/pt/', publisher: 'FamilySearch' },
      { title: 'FamilySearch Wiki: Brasil Genealogia', url: 'https://www.familysearch.org/pt/wiki/Brasil_Genealogia', publisher: 'FamilySearch' },
      { title: 'Portal do Arquivo Nacional (gov.br)', url: 'https://www.gov.br/arquivonacional', publisher: 'Arquivo Nacional' },
    ],
  },
]

for (const item of batch) {
  const data = parseMarkdownArticle(item.file, item)
  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    where: { slug: { equals: data.slug } },
    limit: 1,
    overrideAccess: true,
  })
  if (!found.docs[0]) {
    throw new Error(`Artigo #${item.num} não encontrado no Payload: ${data.slug}`)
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
