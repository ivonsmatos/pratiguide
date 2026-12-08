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
    num: 43,
    slug: 'truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de',
    file: 'docs/artigos/043-truenas-em-pc-antigo.md',
    publishedAt: '2025-04-09T12:00:00.000Z',
    metaTitle: 'TrueNAS em PC antigo: NAS caseiro | PratiGuide',
    metaDescription: 'Transforme um desktop parado em servidor de arquivos com TrueNAS e ZFS, conferindo requisitos de RAM, SSD de boot, SMB e snapshots.',
    targetQuestion: 'Como transformar um PC antigo parado em um NAS doméstico com TrueNAS e ZFS?',
    terms: ['NAS', 'homelab', 'RAID', 'backup 3-2-1', 'self-hosting', 'Docker', 'rede local', 'servidor caseiro'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo em 5 passos para subir o TrueNAS no PC antigo',
      items: [
        { title: 'Passo 1: Revisar hardware, remover GPU dedicada e ajustar BIOS', description: 'Ative SATA AHCI e Restore on AC Power Loss; use SSD separado só para boot.' },
        { title: 'Passo 2: Instalar TrueNAS Community Edition no SSD pequeno', description: 'Grave a ISO, selecione apenas o SSD de boot e anote o IP exibido.' },
        { title: 'Passo 3: Criar Pool ZFS (Mirror ou RAIDZ1) e Datasets', description: 'Separe datasets por tipo de uso (fotos, documentos, mídia, backups).' },
        { title: 'Passo 4: Criar usuário pessoal e compartilhamento SMB', description: 'Acesse a pasta pela rede no Windows, Mac ou celular sem usar conta root.' },
        { title: 'Passo 5: Agendar Snapshots, testes SMART e Scrub', description: 'Ative alertas para detectar desgaste de HD antes da falha.' },
      ],
    },
    sources: [
      { title: 'TrueNAS Documentation Hub (Community Edition / SCALE)', url: 'https://www.truenas.com/docs/', publisher: 'iXsystems / TrueNAS' },
      { title: 'OpenZFS Documentation: Storage Pools, ARC & Integrity', url: 'https://openzfs.github.io/openzfs-docs/', publisher: 'OpenZFS' },
      { title: 'TrueNAS Community Hardware Guide: CMR vs SMR Drives', url: 'https://www.truenas.com/docs/scale/', publisher: 'TrueNAS' },
    ],
  },
  {
    num: 44,
    slug: 'sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme',
    file: 'docs/artigos/044-sensor-de-porta-e-janela-7-automacoes.md',
    publishedAt: '2025-04-11T12:00:00.000Z',
    metaTitle: 'Sensor de porta e janela: 7 automações | PratiGuide',
    metaDescription: 'Use sensores magnéticos Zigbee no Home Assistant para desligar o ar, avisar geladeira aberta, acender closet e travar luz do banheiro.',
    targetQuestion: 'Quais são as melhores automações práticas para sensores de porta e janela além do alarme?',
    terms: ['sensor', 'Zigbee', 'automação local', 'Home Assistant', 'sem nuvem', 'Matter', 'Thread', 'MQTT'],
    sources: [
      { title: 'Home Assistant: Binary Sensor Groups & Duration Triggers', url: 'https://www.home-assistant.io/integrations/group/', publisher: 'Home Assistant' },
      { title: 'Zigbee2MQTT: Contact & Door/Window Sensors Catalog', url: 'https://www.zigbee2mqtt.io/supported-devices/', publisher: 'Zigbee2MQTT' },
      { title: 'Home Assistant Community: Wasp in a Box Occupancy Pattern', url: 'https://www.home-assistant.io/docs/automation/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 45,
    slug: 'senhas-vazadas-como-descobrir-se-a-sua-apareceu-e-o-que-trocar',
    file: 'docs/artigos/045-senhas-vazadas-como-descobrir.md',
    publishedAt: '2025-04-13T12:00:00.000Z',
    metaTitle: 'Senhas vazadas: checar e trocar na ordem | PratiGuide',
    metaDescription: 'Descubra com segurança se seu e-mail ou senha vazou no Have I Been Pwned, siga a ordem de troca em 4 níveis e bloqueie golpes de chantagem.',
    targetQuestion: 'Como descobrir com segurança se minha senha vazou e o que devo trocar primeiro?',
    terms: ['gerenciador de senhas', 'autenticação em duas etapas (2FA)', 'passkeys', 'phishing', 'privacidade', 'backup', 'golpe do Pix', 'VPN'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Ordem certa de resposta em 4 níveis após descobrir vazamento',
      items: [
        { title: 'Nível 1 (Hoje): E-mail principal, bancos, cofre e gov.br', description: 'Troque primeiro as contas que servem de chave-mestra para o resto da vida digital.' },
        { title: 'Nível 2 (Esta semana): Lojas com cartão, redes sociais e operadora', description: 'Evite compras indevidas, sequestro de perfil e golpes de troca de chip.' },
        { title: 'Nível 3: Trocar ou excluir a conta no site vazado', description: 'Se não usa mais o serviço antigo, peça exclusão definitiva dos dados.' },
        { title: 'Nível 4: Encerrar sessões, checar encaminhamentos e ativar 2FA', description: 'Revogue dispositivos desconhecidos e ative 2FA ou passkey em cada conta.' },
      ],
    },
    sources: [
      { title: 'Have I Been Pwned: Breach Lookup & Pwned Passwords (k-anonymity)', url: 'https://haveibeenpwned.com/', publisher: 'Have I Been Pwned' },
      { title: 'NIST SP 800-63B: Digital Identity & Password Guidelines', url: 'https://pages.nist.gov/800-63-3/sp800-63b.html', publisher: 'NIST' },
      { title: 'CERT.br: Cartilha de Segurança (Autenticação e Senhas)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 46,
    slug: 'imigracao-japonesa-no-brasil-koseki-associacoes-e-listas-de-bordo',
    file: 'docs/artigos/046-imigracao-japonesa-no-brasil.md',
    publishedAt: '2025-04-16T12:00:00.000Z',
    metaTitle: 'Imigração japonesa: koseki e acervos | PratiGuide',
    metaDescription: 'Encontre kanjis, província, navio e o caminho para solicitar o Koseki Tohon no Japão usando Museu da Imigração, Bunkyo, RNE e Kenjinkais.',
    targetQuestion: 'Como pesquisar antepassados da imigração japonesa no Brasil e solicitar o Koseki no Japão?',
    terms: ['árvore genealógica', 'FamilySearch', 'registro civil', 'certidão de nascimento', 'certidão de casamento', 'certidão de óbito', 'ancestral', 'homônimo'],
    sources: [
      { title: 'Museu Histórico da Imigração Japonesa no Brasil (Bunkyo)', url: 'https://www.bunkyo.org.br/br/museu-historico/', publisher: 'Bunkyo' },
      { title: 'Museu da Imigração de SP: Acervo Digital de Desembarque', url: 'https://museudaimigracao.org.br/acervodigital', publisher: 'Museu da Imigração' },
      { title: 'Kenren: Federação das Associações de Províncias do Japão no Brasil', url: 'https://kenren.org.br/', publisher: 'Kenren' },
    ],
  },
  {
    num: 47,
    slug: 'rejunte-encardido-ou-falhando-no-banheiro-renovacao-sem-quebrar',
    file: 'docs/artigos/047-rejunte-encardido-ou-falhando-no-banheiro.md',
    publishedAt: '2025-04-18T12:00:00.000Z',
    metaTitle: 'Rejunte encardido no banheiro: renovar | PratiGuide',
    metaDescription: 'Renove o rejunte do box sem quebrar azulejo: raspe 2–3 mm com vídea, aplique rejunte acrílico antimofo na diagonal e vede cantos com silicone.',
    targetQuestion: 'Como renovar rejunte encardido ou falhando no banheiro sem quebrar os azulejos?',
    terms: ['vedação', 'manutenção preventiva', 'ferramentas básicas', 'segurança no reparo', 'registro de água', 'sifão', 'disjuntor', 'quadro de luz'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Renovação completa do rejunte do box em 5 passos',
      items: [
        { title: 'Passo 1: Secar bem o box antes de começar', description: 'Evite trabalhar com água parada dentro das frestas sob o piso.' },
        { title: 'Passo 2: Raspar 2 a 3 mm com raspador de vídea e desengordurar', description: 'Aspire todo o pó e limpe sabonete/shampoo com pano e álcool 70%.' },
        { title: 'Passo 3: Aplicar rejunte acrílico em movimentos diagonais', description: 'Trabalhe 1 m² por vez com desempenadeira de borracha inclinada a 45°.' },
        { title: 'Passo 4: Limpar com esponja bem torcida após 10 a 15 minutos', description: 'Retire o excesso sem encharcar a junta e finalize com pano seco.' },
        { title: 'Passo 5: Selar cantos de 90° com silicone antimofo e aguardar cura', description: 'Respeite 24h de secagem antes de voltar a usar o chuveiro.' },
      ],
    },
    sources: [
      { title: 'ABNT NBR 14992: Argamassa para Rejuntamento de Placas Cerâmicas', url: 'https://www.abnt.org.br/', publisher: 'ABNT' },
      { title: 'Quartzolit Weber: Guia Técnico de Rejuntes Acrílicos e Epóxi', url: 'https://www.quartzolit.weber/', publisher: 'Quartzolit' },
      { title: 'Portokoll: Aplicação e Cura de Rejuntes em Áreas Molhadas', url: 'https://www.portokoll.com.br/', publisher: 'Portokoll' },
    ],
  },
  {
    num: 48,
    slug: 'divisao-de-colonia-de-jatai-epoca-certa-disco-de-cria-e-nova-rainha',
    file: 'docs/artigos/048-divisao-de-colonia-de-jatai.md',
    publishedAt: '2025-04-20T12:00:00.000Z',
    metaTitle: 'Divisão de colônia de jataí passo a passo | PratiGuide',
    metaDescription: 'Aprenda a dividir jataí na primavera: diferencie discos maduros e novos, leve realeira para a caixa filha, troque o local e evite forídeos.',
    targetQuestion: 'Como fazer a divisão de uma colônia de abelha jataí na época certa e formar nova rainha?',
    terms: ['jataí', 'colônia', 'caixa racional', 'abelha sem ferrão', 'meliponário', 'meliponicultura', 'mandaçaia', 'uruçu'],
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo seguro da divisão de jataí em 4 etapas',
      items: [
        { title: 'Etapa 1: Confirmar prontidão (primavera/verão, > 22 °C e realeira)', description: 'Só divida colônia populosa com 4+ discos maduros claros e realeira visível.' },
        { title: 'Etapa 2: Montar a caixa filha com discos maduros + realeira', description: 'Mantenha a orientação vertical original, apoie em bolinhas de cera e evite potes rasgados.' },
        { title: 'Etapa 3: Trocar posições entre caixa filha e caixa mãe', description: 'Deixe a filha no ponto exato da mãe (recebe campeiras) e mova a mãe 3 a 5 m.' },
        { title: 'Etapa 4: Vedar frestas, aguardar 48h e confirmar postura em 25–30 dias', description: 'Evite abrir todo dia; valide novos discos escuros pelo acetato após 3 a 4 semanas.' },
      ],
    },
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102', publisher: 'Embrapa' },
      { title: 'Embrapa Meio Ambiente: Multiplicação racional de Tetragonisca angustula', url: 'https://www.embrapa.br/meio-ambiente', publisher: 'Embrapa' },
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
