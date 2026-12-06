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

const glossaryItems = [
  {
    term: 'Home Assistant',
    en: 'Home Assistant',
    es: 'Home Assistant',
    doNotTranslate: true,
    note: 'Plataforma open source de automação residencial local que centraliza dispositivos, sensores e rotinas na rede doméstica.',
  },
  {
    term: 'automação local',
    en: 'local automation',
    es: 'automatización local',
    doNotTranslate: false,
    note: 'Execução de comandos e rotinas dentro da rede da casa, sem depender de servidores externos ou acesso à internet.',
  },
  {
    term: 'Zigbee',
    en: 'Zigbee',
    es: 'Zigbee',
    doNotTranslate: true,
    note: 'Protocolo sem fio de baixo consumo baseado no padrão IEEE 802.15.4 em 2,4 GHz com rede em malha (mesh) local.',
  },
  {
    term: 'Matter',
    en: 'Matter',
    es: 'Matter',
    doNotTranslate: true,
    note: 'Padrão aberto de camada de aplicação sobre IP (Wi-Fi, Ethernet ou Thread) mantido pela Connectivity Standards Alliance para controle local interoperável.',
  },
  {
    term: 'Thread',
    en: 'Thread',
    es: 'Thread',
    doNotTranslate: true,
    note: 'Protocolo de rede mesh de baixo consumo baseado em IPv6 sobre IEEE 802.15.4 em 2,4 GHz, integrado à rede doméstica via Thread Border Router.',
  },
  {
    term: 'Z-Wave',
    en: 'Z-Wave',
    es: 'Z-Wave',
    doNotTranslate: true,
    note: 'Protocolo sem fio mesh sub-GHz dedicado a automação residencial local, com frequências regulatórias específicas por região.',
  },
  {
    term: 'coordenador Zigbee',
    en: 'Zigbee coordinator',
    es: 'coordinador Zigbee',
    doNotTranslate: false,
    note: 'Adaptador de rádio (USB ou Ethernet) responsável por criar, gerenciar e autenticar a rede mesh Zigbee junto ao controlador local.',
  },
  {
    term: 'casa inteligente sem nuvem',
    en: 'cloud-free smart home',
    es: 'casa inteligente sin nube',
    doNotTranslate: false,
    note: 'Residência automatizada cujo controle básico, sensores e rotinas continuam operando normalmente quando a internet externa cai.',
  },
]

const entityIds = []
for (const entry of glossaryItems) {
  const existing = await payload.find({
    collection: 'glossary',
    where: { term: { equals: entry.term } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    const updated = await payload.update({
      collection: 'glossary',
      id: existing.docs[0].id,
      data: entry,
      overrideAccess: true,
    })
    entityIds.push(updated.id)
  } else {
    const created = await payload.create({
      collection: 'glossary',
      data: entry,
      overrideAccess: true,
    })
    entityIds.push(created.id)
  }
}
console.log('GLOSSARY_SYNCED:', entityIds.length)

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
  const pattern = /(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`)/g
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
      nodes.push(textNode(match[5], 16))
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

const md = readFileSync('docs/artigos/002-automacao-sem-nuvem.md', 'utf8')
const sectionChunks = md.split(/^## /m).slice(1)
const sections = new Map()
for (const chunk of sectionChunks) {
  const [title, ...rest] = chunk.split(/\r?\n/)
  sections.set(title.trim(), rest.join('\n').trim())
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

const sourcesItems = [
  { title: 'Home Assistant — Installation Guides', url: 'https://www.home-assistant.io/installation/', publisher: 'Home Assistant' },
  { title: 'Home Assistant — Zigbee Home Automation (ZHA)', url: 'https://www.home-assistant.io/integrations/zha/', publisher: 'Home Assistant' },
  { title: 'Home Assistant — Understanding Automations', url: 'https://www.home-assistant.io/docs/automation/', publisher: 'Home Assistant' },
  { title: 'Home Assistant — Matter Integration', url: 'https://www.home-assistant.io/integrations/matter/', publisher: 'Home Assistant' },
  { title: 'Home Assistant — Thread Integration', url: 'https://www.home-assistant.io/integrations/thread/', publisher: 'Home Assistant' },
  { title: 'Home Assistant — Z-Wave Integration', url: 'https://www.home-assistant.io/integrations/zwave_js/', publisher: 'Home Assistant' },
  { title: 'Connectivity Standards Alliance (CSA)', url: 'https://csa-iot.org/', publisher: 'Connectivity Standards Alliance' },
]

const contentBlocks = []
const skipTitles = new Set([
  'Resposta direta (DirectAnswer)',
  'Pontos principais (Key takeaways)',
  'Resumo falável (TL;DR)',
  'Perguntas frequentes (FAQ)',
  'Fontes oficiais consultadas',
  'Próximo passo',
])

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
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim() || 'yaml'
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      flushRichText()
      contentBlocks.push({
        blockType: 'code',
        language: lang,
        code: codeLines.join('\n'),
        caption: 'Exemplo de automação local de iluminação por presença no Home Assistant (YAML)',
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
      const headers = tableLines[0].split('|').slice(1, -1).map((c) => c.trim())
      const rows = tableLines.slice(2).map((row) => row.split('|').slice(1, -1).map((c) => c.trim()))
      for (const row of rows) {
        const formatted = row.map((cell, idx) => `**${headers[idx]}:** ${cell}`).join(' · ')
        currentNodes.push(paragraph(formatted))
      }
      continue
    }
    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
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

contentBlocks.push({
  blockType: 'steps',
  title: 'Resumo dos 7 passos para montar automação sem nuvem',
  items: [
    { title: 'Passo 1 — Definir 1 cômodo e revisar o roteador (20 min)', description: 'Escolha um cenário útil de baixo risco, fixe o canal Wi-Fi 2,4 GHz em 1, 6 ou 11 e habilite IPv6 local se for usar Matter ou Thread.' },
    { title: 'Passo 2 — Instalar Home Assistant OS cabeado (45 min)', description: 'Grave o Home Assistant OS no hardware escolhido, conecte por cabo Ethernet ao roteador e crie reserva de IP fixo no DHCP.' },
    { title: 'Passo 3 — Proteger acesso e criar 1º backup (20 min)', description: 'Defina senha única, ative autenticação em duas etapas e baixe o primeiro backup completo fora do equipamento principal.' },
    { title: 'Passo 4 — Conectar coordenador Zigbee ou Matter/Thread (25 min)', description: 'Use cabo extensor USB 2.0 longe de portas USB 3.0, configure ZHA em canal livre do Wi-Fi ou habilite o Matter Server.' },
    { title: 'Passo 5 — Parear 1 sensor e 1 atuador (20 min)', description: 'Pareie perto do coordenador e renomeie entidades por cômodo e função para manter a documentação limpa.' },
    { title: 'Passo 6 — Criar automação local com fallback manual (25 min)', description: 'Configure gatilho, condição e ação no Home Assistant preservando o botão físico da parede.' },
    { title: 'Passo 7 — Executar o teste offline sem cabo WAN (15 min)', description: 'Desconecte a entrada de internet do roteador, aguarde dois minutos e valide sensor, painel local e interruptor físico.' },
  ],
})
contentBlocks.push({ blockType: 'faq', items: faqItems })
contentBlocks.push({ blockType: 'sources', items: sourcesItems })

const nextStepBody = sections.get('Próximo passo').split(/\r?\n---\r?\n/)[0].trim()
contentBlocks.push({
  blockType: 'richText',
  body: richText([heading('Próximo passo', 'h2'), paragraph(nextStepBody)]),
})

const slug = 'automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet'
const found = await payload.find({
  collection: 'articles',
  locale: 'pt',
  where: { slug: { equals: slug } },
  limit: 1,
  overrideAccess: true,
})
if (!found.docs[0]) throw new Error('Artigo #2 não encontrado no Payload')

const updated = await payload.update({
  collection: 'articles',
  id: found.docs[0].id,
  locale: 'pt',
  data: {
    title: 'Automação sem nuvem: por que sua casa não precisa depender da internet',
    slug,
    excerpt: 'Aprenda a montar automação sem nuvem com Home Assistant, Zigbee e Matter: passo a passo local, checklist e teste sem internet para a casa não parar.',
    entities: entityIds,
    content: contentBlocks,
    lastFactCheckedAt: '2026-12-06',
    hasAffiliateLinks: false,
    seo: {
      metaTitle: 'Automação sem nuvem: passo a passo local | PratiGuide',
      metaDescription: 'Aprenda a montar automação sem nuvem com Home Assistant, Zigbee e Matter: passo a passo local, checklist e teste sem internet para a casa não parar.',
      noIndex: false,
    },
    answer: {
      targetQuestion: 'Como fazer passo a passo: automação sem nuvem?',
      directAnswer,
      keyTakeaways: takeaways,
      speakableSummary,
    },
    _status: 'published',
  },
  draft: false,
  overrideAccess: true,
})

console.log('ARTICLE_UPDATED:', { id: updated.id, slug: updated.slug, blocks: contentBlocks.length })
process.exit(0)
