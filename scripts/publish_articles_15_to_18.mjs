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
    num: 15,
    file: 'docs/artigos/015-passkeys-sem-misterio.md',
    publishedAt: '2025-02-02T12:00:00.000Z',
    targetQuestion: 'Vale a pena e como decidir: passkeys sem mistério?',
    terms: ['autenticação em duas etapas (2FA)', 'passkeys', 'gerenciador de senhas', 'phishing', 'backup', 'VPN', 'privacidade', 'golpe do Pix'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo dos 5 passos para ativar sua primeira passkey',
      items: [
        { title: 'Passo 1: Atualizar aparelho e bloqueio de tela (5 min)', description: 'Confirme sistema e navegador atualizados com biometria ou PIN forte.' },
        { title: 'Passo 2: Escolher onde salvar a passkey (5 min)', description: 'Prefira seu gerenciador de senhas multiplataforma se usar Android, iPhone, Windows ou Linux.' },
        { title: 'Passo 3: Ativar na tela oficial de segurança (5 min)', description: 'Crie a chave de acesso na Conta Google, Apple ou Microsoft confirmando com biometria.' },
        { title: 'Passo 4: Testar o login em aba anônima (5 min)', description: 'Valide que o acesso entra sem digitar senha antes de mudar outras contas.' },
        { title: 'Passo 5: Preservar rota de recuperação (5 min)', description: 'Mantenha senha forte no cofre e códigos de reserva em papel guardados fora do celular.' },
      ],
    },
    sources: [
      { title: 'FIDO Alliance: Passkeys.com', url: 'https://passkeys.com/', publisher: 'FIDO Alliance' },
      { title: 'Ajuda da Conta do Google: Segurança e verificação', url: 'https://support.google.com/accounts/answer/185839', publisher: 'Google' },
      { title: 'CERT.br: Fascículo Autenticação (Cartilha de Segurança)', url: 'https://cartilha.cert.br/fasciculos/autenticacao/fasciculo-autenticacao.pdf', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 16,
    file: 'docs/artigos/016-certidoes-de-nascimento-casamento-e-obito.md',
    publishedAt: '2025-02-05T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: certidões de nascimento, casamento e óbito?',
    terms: ['árvore genealógica', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'registro civil', 'FamilySearch', 'ancestral', 'homônimo'],
    sources: [
      { title: 'Portal Oficial do Registro Civil (ON-RCPN)', url: 'https://www.registrocivil.org.br/', publisher: 'Registro Civil do Brasil' },
      { title: 'Conselho Nacional de Justiça (CNJ)', url: 'https://www.cnj.jus.br/', publisher: 'CNJ' },
      { title: 'FamilySearch Wiki: Brasil Genealogia', url: 'https://www.familysearch.org/pt/wiki/Brasil_Genealogia', publisher: 'FamilySearch' },
      { title: 'Portal do Arquivo Nacional (gov.br)', url: 'https://www.gov.br/arquivonacional', publisher: 'Arquivo Nacional' },
    ],
  },
  {
    num: 17,
    file: 'docs/artigos/017-sifao-vazando-ou-com-mau-cheiro.md',
    publishedAt: '2025-02-07T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: sifão vazando ou com mau cheiro?',
    terms: ['manutenção preventiva', 'vedação', 'disjuntor', 'quadro de luz', 'sifão', 'registro de água', 'ferramentas básicas', 'segurança no reparo'],
    sources: [
      { title: 'Tigre: Sifões, válvulas e desconectores hidráulicos', url: 'https://www.tigre.com.br/', publisher: 'Tigre' },
      { title: 'Deca: Metais sanitários, válvulas e sifões', url: 'https://www.deca.com.br/', publisher: 'Deca' },
      { title: 'Sabesp: Uso consciente e cuidados hidráulicos residenciais', url: 'https://www.sabesp.com.br/', publisher: 'Sabesp' },
      { title: 'Corpo de Bombeiros: Segurança em ambientes domésticos', url: 'https://www.ba.gov.br/bombeiros/ambientes-domesticos', publisher: 'CBMBA' },
    ],
  },
  {
    num: 18,
    file: 'docs/artigos/018-caixa-racional-para-abelhas-nativas.md',
    publishedAt: '2025-02-09T12:00:00.000Z',
    targetQuestion: 'O que é e como funciona: caixa racional para abelhas nativas?',
    terms: ['abelha sem ferrão', 'meliponário', 'caixa racional', 'jataí', 'mandaçaia', 'uruçu', 'colônia', 'meliponicultura'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo dos 5 passos para conferir uma caixa racional antes do enxame',
      items: [
        { title: 'Passo 1: Conferir encaixe plano entre módulos (3 min)', description: 'Empilhe contra a luz e lixe eventuais bordas que deixem frestas grossas.' },
        { title: 'Passo 2: Checar diâmetro do furo de entrada (2 min)', description: 'Valide 8 a 10 mm para jataí ou 12 a 15 mm para mandaçaia e uruçu, sem entrada de chuva.' },
        { title: 'Passo 3: Colocar acetato transparente sob a tampa (3 min)', description: 'Permite observar a colônia rapidamente sem perder calor nem atrair forídeos.' },
        { title: 'Passo 4: Iniciar apenas com ninho e sobreninho (4 min)', description: 'Só empilhe a melgueira quando o ninho estiver populoso e consolidado.' },
        { title: 'Passo 5: Passar fita crepe externa nas juntas (3 min)', description: 'Protege contra vento e forídeos enquanto as abelhas vedam o interior com própolis.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa: Meliponicultura: criação de abelhas sem ferrão', url: 'https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409474/meliponicultura-criacao-de-abelhas-sem-ferrao', publisher: 'Embrapa' },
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
