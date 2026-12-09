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
  if (config.metaTitle.length > 60) {
    throw new Error(`Artigo #${config.num} metaTitle > 60 chars (${config.metaTitle.length})`)
  }
  if (config.metaDescription.length > 160) {
    throw new Error(`Artigo #${config.num} metaDescription > 160 chars (${config.metaDescription.length})`)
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
    num: 187,
    slug: 'firewall-em-casa-com-opnsense-primeiro-passo-alem-do-roteador-da',
    file: 'docs/artigos/187-firewall-casa-opnsense-primeiro-passo-alem-roteador.md',
    publishedAt: '2026-03-11T12:00:00.000Z',
    metaTitle: 'Firewall OPNsense em casa: guia inicial | PratiGuide',
    metaDescription: 'Substitua o roteador da operadora por um firewall OPNsense em mini PC: placas Intel, modo bridge ou DMZ, Unbound DNS, WireGuard e backup XML seguro.',
    targetQuestion: 'Como dar o primeiro passo além do roteador da operadora montando um firewall doméstico estável com OPNsense?',
    terms: ['homelab', 'self-hosting', 'backup 3-2-1', 'privacidade'],
    sources: [
      { title: 'OPNsense Official Documentation: Installation, Initial Setup and Hardware Requirements', url: 'https://docs.opnsense.org/', publisher: 'Deciso / OPNsense Project' },
      { title: 'OPNsense Official Documentation: Unbound DNS and WireGuard VPN Configuration', url: 'https://docs.opnsense.org/manual/unbound.html', publisher: 'OPNsense Project' },
      { title: "IETF RFC 8375: Special-Use Domain 'home.arpa.'", url: 'https://datatracker.ietf.org/doc/html/rfc8375', publisher: 'IETF' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Redes Domésticas e Roteadores)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 188,
    slug: 'iluminacao-circadiana-em-casa-luz-que-acompanha-o-horario-do-dia',
    file: 'docs/artigos/188-iluminacao-circadiana-casa-luz-acompanha-horario-dia.md',
    publishedAt: '2026-03-13T12:00:00.000Z',
    metaTitle: 'Iluminação circadiana local em casa | PratiGuide',
    metaDescription: 'Configure iluminação circadiana 100% local com lâmpadas CCT Zigbee ou Matter e Adaptive Lighting no Home Assistant para foco de dia e sono à noite.',
    targetQuestion: 'Como configurar iluminação circadiana 100% local em casa para ajustar brilho e temperatura de cor ao longo do dia sem atrapalhar o sono?',
    terms: ['Home Assistant', 'automação local', 'Zigbee'],
    sources: [
      { title: 'CDC / NIOSH: The Color of the Light Affects the Circadian Rhythms', url: 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod2/20.html', publisher: 'CDC / NIOSH' },
      { title: 'Harvard Health Publishing: Blue Light Has a Dark Side', url: 'https://www.health.harvard.edu/staying-healthy/blue-light-has-a-dark-side', publisher: 'Harvard Medical School' },
      { title: 'Adaptive Lighting for Home Assistant: Official Documentation', url: 'https://github.com/basnijholt/adaptive-lighting', publisher: 'Adaptive Lighting Project' },
      { title: 'Home Assistant Documentation: Light Integration and Local Control', url: 'https://www.home-assistant.io/integrations/light/', publisher: 'Home Assistant' },
    ],
  },
  {
    num: 189,
    slug: 'criptografia-de-disco-no-notebook-bitlocker-filevault-e-luks-sem-drama',
    file: 'docs/artigos/189-criptografia-disco-notebook-bitlocker-filevault-luks.md',
    publishedAt: '2026-03-15T12:00:00.000Z',
    metaTitle: 'Criptografia no notebook: BitLocker e LUKS | PratiGuide',
    metaDescription: 'Ative BitLocker no Windows, FileVault no Mac ou LUKS no Linux sem drama: confira o status real, proteja a chave de recuperação e evite perder dados.',
    targetQuestion: 'Como ativar criptografia completa de disco no notebook usando BitLocker, FileVault ou LUKS sem risco de perder acesso aos próprios arquivos?',
    terms: ['privacidade', 'gerenciador de senhas', 'backup 3-2-1'],
    sources: [
      { title: 'Microsoft Learn: BitLocker Overview and Recovery Key Guide', url: 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/', publisher: 'Microsoft' },
      { title: 'Apple Support: Protect Data on Your Mac with FileVault', url: 'https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac', publisher: 'Apple' },
      { title: 'ArchWiki / cryptsetup: dm-crypt and LUKS Disk Encryption Best Practices', url: 'https://wiki.archlinux.org/title/Dm-crypt', publisher: 'Arch Linux Documentation' },
      { title: 'CERT.br / NIC.br: Cartilha de Segurança para Internet (Criptografia e Dispositivos)', url: 'https://cartilha.cert.br/', publisher: 'CERT.br / NIC.br' },
    ],
  },
  {
    num: 190,
    slug: 'quanto-custa-pesquisar-genealogia-o-que-e-gratis-e-o-que-vale-pagar',
    file: 'docs/artigos/190-quanto-custa-pesquisar-genealogia-gratis-vale-pagar.md',
    publishedAt: '2026-03-18T12:00:00.000Z',
    metaTitle: 'Quanto custa pesquisar genealogia | PratiGuide',
    metaDescription: 'Saiba o que é 100% grátis na genealogia (FamilySearch, jornais, arquivos) e quando vale pagar certidões em inteiro teor, DNA ou assinaturas curtas.',
    targetQuestion: 'Quanto custa pesquisar genealogia no Brasil, o que realmente dá para fazer de graça e em quais etapas vale a pena investir dinheiro?',
    terms: ['árvore genealógica', 'ancestral', 'registro civil', 'homônimo'],
    sources: [
      { title: 'FamilySearch: Ajuda Oficial e Recursos Gratuitos de Pesquisa Genealógica', url: 'https://www.familysearch.org/pt/help/', publisher: 'FamilySearch' },
      { title: 'Portal Oficial do Registro Civil do Brasil (ARPEN-Brasil): Consulta e Emissão', url: 'https://registrocivil.org.br/', publisher: 'ARPEN-Brasil' },
      { title: 'Biblioteca Nacional Digital: Hemeroteca Digital Brasileira', url: 'https://memoria.bn.gov.br/', publisher: 'Fundação Biblioteca Nacional' },
      { title: 'Gramps Project: Free Open-Source Genealogy Software', url: 'https://gramps-project.org/', publisher: 'Gramps Project' },
    ],
  },
  {
    num: 191,
    slug: 'calha-entupida-e-transbordando-limpeza-caimento-e-tela-protetora',
    file: 'docs/artigos/191-calha-entupida-transbordando-limpeza-caimento-tela.md',
    publishedAt: '2026-03-20T12:00:00.000Z',
    metaTitle: 'Calha entupida: limpeza, caimento e tela | PratiGuide',
    metaDescription: 'Resolva calha entupida e transbordando com segurança: limpeza a seco, desobstrução do condutor, caimento certo (0,5% a 1%), vedação PU e tela certa.',
    targetQuestion: 'Como limpar calha entupida com segurança, corrigir o caimento quando acumula água parada e escolher entre ralo pinha ou tela protetora?',
    terms: ['manutenção preventiva', 'segurança no reparo', 'ferramentas básicas'],
    sources: [
      { title: 'ABNT NBR 10844: Instalações Prediais de Águas Pluviais (Declividade de Calhas)', url: 'https://www.abntcatalogo.com.br/', publisher: 'ABNT' },
      { title: 'Ministério da Saúde: Prevenção à Dengue e Eliminação de Água Parada em Calhas', url: 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/d/dengue', publisher: 'Ministério da Saúde / Brasil' },
      { title: 'NIOSH / CDC: Ladder Safety Guidelines for Home Exterior Maintenance', url: 'https://www.cdc.gov/niosh/falls/ladder-safety/index.html', publisher: 'NIOSH / CDC' },
      { title: 'CBIC / Guia de Manutenção Predial: Sistemas de Cobertura e Águas Pluviais', url: 'https://cbic.org.br/', publisher: 'CBIC' },
    ],
  },
  {
    num: 192,
    slug: 'cera-entrada-da-colonia-e-voo-sinais-externos-de-saude-sem-abrir-a',
    file: 'docs/artigos/192-cera-entrada-colonia-voo-sinais-externos-saude.md',
    publishedAt: '2026-03-22T12:00:00.000Z',
    metaTitle: 'Sinais externos de saúde na caixa de abelha | PratiGuide',
    metaDescription: 'Avalie a saúde da colônia de abelhas sem ferrão sem abrir a caixa: leia a entrada de cera ou barro, retorno com pólen, guardas, cheiro e som interno.',
    targetQuestion: 'Como avaliar a saúde de uma colônia de abelhas sem ferrão sem abrir a caixa observando a entrada de cera ou barro, o voo, o pólen e a higiene?',
    terms: ['meliponicultura', 'abelha sem ferrão', 'colônia', 'meliponário', 'jataí', 'mandaçaia'],
    sources: [
      { title: 'Embrapa: Meliponicultura: 500 Perguntas e 500 Respostas (Biologia e Manejo)', url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf', publisher: 'Embrapa' },
      { title: 'USP / Laboratório de Abelhas (IB-USP): Biologia e Comportamento de Abelhas Sem Ferrão', url: 'https://www.ib.usp.br/abelhas/', publisher: 'Universidade de São Paulo' },
      { title: 'A.B.E.L.H.A.: Guia de Boas Práticas e Manejo de Abelhas Sem Ferrão', url: 'https://abelha.org.br/', publisher: 'A.B.E.L.H.A.' },
      { title: 'Paulo Nogueira-Neto: Vida e Criação de Abelhas Indígenas Sem Ferrão', url: 'https://www.ib.usp.br/abelhas/', publisher: 'USP / Referência Clássica' },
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
