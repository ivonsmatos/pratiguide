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

const glossaryByArticle = {
  3: [
    {
      term: 'autenticação em duas etapas (2FA)',
      en: 'two-factor authentication (2FA)',
      es: 'autenticación en dos pasos (2FA)',
      doNotTranslate: false,
      note: 'Camada adicional de verificação de acesso que exige um segundo fator (app autenticador, chave física ou código de reserva) além da senha.',
    },
    {
      term: 'passkeys',
      en: 'passkeys',
      es: 'passkeys',
      doNotTranslate: true,
      note: 'Credenciais criptográficas baseadas em chaves públicas e privadas (FIDO2/WebAuthn) que substituem senhas tradicionais com resistência a phishing.',
    },
    {
      term: 'gerenciador de senhas',
      en: 'password manager',
      es: 'gestor de contraseñas',
      doNotTranslate: false,
      note: 'Cofre criptografado que gera, guarda e preenche senhas únicas e longas para cada site e aplicativo, protegido por uma única senha-mestra.',
    },
    {
      term: 'phishing',
      en: 'phishing',
      es: 'phishing',
      doNotTranslate: true,
      note: 'Tentativa de engenharia social por e-mail, mensagem ou site falso para enganar a vítima e capturar senhas, códigos ou dados bancários.',
    },
    {
      term: 'backup',
      en: 'backup',
      es: 'respaldo',
      doNotTranslate: true,
      note: 'Cópia de segurança testada e independente de arquivos ou cofres, mantida separada do dispositivo original para recuperação em caso de perda.',
    },
    {
      term: 'VPN',
      en: 'VPN',
      es: 'VPN',
      doNotTranslate: true,
      note: 'Rede privada virtual que cria um túnel criptografado para o tráfego de internet, protegendo conexões em redes Wi-Fi públicas ou acesso remoto doméstico.',
    },
    {
      term: 'privacidade',
      en: 'privacy',
      es: 'privacidad',
      doNotTranslate: false,
      note: 'Conjunto de práticas e controles para limitar a exposição de dados pessoais, acessos e rastreamento em dispositivos e serviços digitais.',
    },
    {
      term: 'golpe do Pix',
      en: 'Pix instant-payment scam',
      es: 'estafa de Pix',
      doNotTranslate: false,
      note: 'Fraude financeira que usa falsos pedidos de parentes, links maliciosos ou invasão de contas para induzir transferências instantâneas via Pix.',
    },
  ],
  4: [
    {
      term: 'árvore genealógica',
      en: 'family tree',
      es: 'árbol genealógico',
      doNotTranslate: false,
      note: 'Representação estruturada dos laços de parentesco entre gerações, comprovada idealmente por documentos civis, religiosos ou históricos.',
    },
    {
      term: 'certidão de nascimento',
      en: 'birth certificate',
      es: 'acta de nacimiento',
      doNotTranslate: false,
      note: 'Documento civil que comprova data, local de nascimento, filiação e, geralmente, os nomes dos avós paternos e maternos.',
    },
    {
      term: 'certidão de casamento',
      en: 'marriage certificate',
      es: 'acta de matrimonio',
      doNotTranslate: false,
      note: 'Documento civil que registra a união, idades ou datas de nascimento dos cônjuges, filiação, naturalidade e eventual alteração de sobrenome.',
    },
    {
      term: 'certidão de óbito',
      en: 'death certificate',
      es: 'acta de defunción',
      doNotTranslate: false,
      note: 'Documento civil que informa data, local e causa da morte, estado civil, filiação e, frequentemente, lista de filhos deixados.',
    },
    {
      term: 'registro civil',
      en: 'civil registry',
      es: 'registro civil',
      doNotTranslate: false,
      note: 'Sistema oficial de cartórios que registra nascimentos, casamentos e óbitos no Brasil desde o final do século XIX.',
    },
    {
      term: 'FamilySearch',
      en: 'FamilySearch',
      es: 'FamilySearch',
      doNotTranslate: true,
      note: 'Plataforma gratuita mantida sem fins lucrativos que reúne bilhões de registros históricos digitalizados e árvore genealógica colaborativa.',
    },
    {
      term: 'ancestral',
      en: 'ancestor',
      es: 'ancestro',
      doNotTranslate: false,
      note: 'Antepassado direto de uma pessoa em gerações anteriores, como pais, avós, bisavós e trisavós.',
    },
    {
      term: 'homônimo',
      en: 'namesake (homonym)',
      es: 'homónimo',
      doNotTranslate: false,
      note: 'Duas ou mais pessoas diferentes que compartilham o mesmo nome completo ou muito parecido na mesma época ou região.',
    },
  ],
  5: [
    {
      term: 'manutenção preventiva',
      en: 'preventive maintenance',
      es: 'mantenimiento preventivo',
      doNotTranslate: false,
      note: 'Rotina periódica de inspeções e pequenos ajustes na casa para evitar vazamentos, curto-circuitos e reparos emergenciais caros.',
    },
    {
      term: 'vedação',
      en: 'seal and washer',
      es: 'sellado y empaque',
      doNotTranslate: false,
      note: 'Elemento físico (borracha, anel o-ring, fita PTFE ou disco cerâmico) responsável por impedir passagem de água em conexões e registros.',
    },
    {
      term: 'disjuntor',
      en: 'circuit breaker',
      es: 'disyuntor',
      doNotTranslate: false,
      note: 'Dispositivo de proteção elétrica que interrompe automaticamente o circuito em sobrecarga ou curto-circuito e permite desligamento manual seguro.',
    },
    {
      term: 'quadro de luz',
      en: 'electrical panel',
      es: 'tablero eléctrico',
      doNotTranslate: false,
      note: 'Painel central onde ficam organizados o disjuntor geral, os disjuntores de cada circuito e os dispositivos DR e DPS da residência.',
    },
    {
      term: 'sifão',
      en: 'sink trap (P-trap)',
      es: 'sifón',
      doNotTranslate: false,
      note: 'Tubo curvo instalado sob pias e lavatórios que retém um fecho hídrico permanente para bloquear o retorno de odores do esgoto.',
    },
    {
      term: 'registro de água',
      en: 'water shutoff valve',
      es: 'llave de paso de agua',
      doNotTranslate: false,
      note: 'Válvula instalada na tubulação de entrada ou no ramal de um cômodo para interromper o fluxo de água durante reparos hidráulicos.',
    },
    {
      term: 'ferramentas básicas',
      en: 'basic home toolkit',
      es: 'herramientas básicas',
      doNotTranslate: false,
      note: 'Conjunto enxuto de chaves, alicate, fita veda-rosca, trena e chave de teste suficiente para resolver a maioria dos pequenos reparos domésticos.',
    },
    {
      term: 'segurança no reparo',
      en: 'home repair safety',
      es: 'seguridad en reparaciones',
      doNotTranslate: false,
      note: 'Conjunto de medidas prévias de proteção (desligar disjuntor, fechar registro, manter piso seco e reconhecer limites) antes de qualquer manutenção.',
    },
  ],
  6: [
    {
      term: 'abelha sem ferrão',
      en: 'stingless bee',
      es: 'abeja sin aguijón',
      doNotTranslate: false,
      note: 'Abelha nativa da tribo Meliponini com ferrão atrofiado, incapaz de ferroar e essencial para a polinização da flora brasileira.',
    },
    {
      term: 'meliponário',
      en: 'meliponary',
      es: 'meliponario',
      doNotTranslate: false,
      note: 'Local planejado e protegido destinado a abrigar caixas racionais de abelhas nativas sem ferrão com acesso a flores e água limpa.',
    },
    {
      term: 'caixa racional',
      en: 'rational hive box',
      es: 'caja racional',
      doNotTranslate: false,
      note: 'Colmeia modular de madeira projetada nas medidas internas adequadas a cada espécie nativa para facilitar o manejo sem destruir o ninho.',
    },
    {
      term: 'jataí',
      en: 'Jataí (Tetragonisca angustula)',
      es: 'jataí (Tetragonisca angustula)',
      doNotTranslate: true,
      note: 'Espécie nativa sem ferrão de pequeno porte, muito dócil e amplamente distribuída no Brasil, ideal para iniciantes em quintais urbanos.',
    },
    {
      term: 'mandaçaia',
      en: 'Mandaçaia (Melipona quadrifasciata)',
      es: 'mandaçaia (Melipona quadrifasciata)',
      doNotTranslate: true,
      note: 'Abelha nativa sem ferrão dócil de porte médio com faixas amarelas no abdômen, comum no Sul, Sudeste e áreas serranas do Brasil.',
    },
    {
      term: 'uruçu',
      en: 'Uruçu (Melipona scutellaris)',
      es: 'uruçu (Melipona scutellaris)',
      doNotTranslate: true,
      note: 'Grupo de abelhas nativas sem ferrão de porte maior, muito valorizadas pela polinização e pelo mel aromático em regiões de ocorrência natural.',
    },
    {
      term: 'colônia',
      en: 'bee colony',
      es: 'colonia',
      doNotTranslate: false,
      note: 'Família organizada de abelhas formada por rainha, operárias, machos, discos de cria e potes de mel e pólen dentro de um ninho.',
    },
    {
      term: 'meliponicultura',
      en: 'meliponiculture',
      es: 'meliponicultura',
      doNotTranslate: false,
      note: 'Criação racional e sustentável de abelhas nativas sem ferrão voltada à polinização, conservação ambiental, educação ou produção de mel.',
    },
  ],
}

const entityIdMap = {}
for (const [num, entries] of Object.entries(glossaryByArticle)) {
  entityIdMap[num] = []
  for (const entry of entries) {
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
      entityIdMap[num].push(updated.id)
    } else {
      const created = await payload.create({
        collection: 'glossary',
        data: entry,
        overrideAccess: true,
      })
      entityIdMap[num].push(created.id)
    }
  }
}
console.log('GLOSSARY_SYNCED_BY_ARTICLE:', Object.fromEntries(Object.entries(entityIdMap).map(([k, v]) => [k, v.length])))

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

  const titleMatch = md.match(/^#\s+(.+)$/m)
  const slugMatch = md.match(/^Slug PT:\s+(.+)$/m)
  const metaTitleMatch = md.match(/^Meta title \([^)]+\):\s+(.+)$/m)
  const metaDescMatch = md.match(/^Meta description \([^)]+\):\s+(.+)$/m)

  const title = titleMatch[1].trim()
  const slug = slugMatch[1].trim()
  const metaTitle = metaTitleMatch[1].trim()
  const metaDescription = metaDescMatch[1].trim()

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
      if (line.startsWith('```')) {
        const lang = line.slice(3).trim() || 'text'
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
        !lines[i].trim().startsWith('```') &&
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
    entities: entityIdMap[config.num],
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

const pillars = [
  {
    num: 3,
    file: 'docs/artigos/003-gerenciador-de-senhas-para-a-familia.md',
    publishedAt: '2025-01-05T12:00:00.000Z',
    targetQuestion: 'Como escolher e implantar um gerenciador de senhas para a família?',
    sources: [
      {
        title: 'CERT.br: Dicas Rápidas de Segurança para a Internet',
        url: 'https://cartilha.cert.br/dicas-rapidas/',
        publisher: 'CERT.br / NIC.br',
      },
      {
        title: 'CERT.br: Fascículo Autenticação (Cartilha de Segurança)',
        url: 'https://cartilha.cert.br/fasciculos/autenticacao/fasciculo-autenticacao.pdf',
        publisher: 'CERT.br / NIC.br',
      },
      {
        title: 'Bitwarden Help: Getting Started with Organizations',
        url: 'https://bitwarden.com/help/getting-started-organizations/',
        publisher: 'Bitwarden',
      },
      {
        title: 'Bitwarden Help: Emergency Access',
        url: 'https://bitwarden.com/help/emergency-access/',
        publisher: 'Bitwarden',
      },
    ],
  },
  {
    num: 4,
    file: 'docs/artigos/004-arvore-genealogica-do-zero.md',
    publishedAt: '2025-01-08T12:00:00.000Z',
    targetQuestion: 'Como montar uma árvore genealógica do zero a partir de documentos?',
    sources: [
      {
        title: 'FamilySearch: Pesquisa gratuita de registros históricos',
        url: 'https://www.familysearch.org/pt/',
        publisher: 'FamilySearch',
      },
      {
        title: 'FamilySearch Wiki: Genealogia do Brasil',
        url: 'https://www.familysearch.org/pt/wiki/Brasil_Genealogia',
        publisher: 'FamilySearch',
      },
      {
        title: 'Arquivo Nacional: Sistema de Informações do Arquivo Nacional (SIAN)',
        url: 'https://sian.an.gov.br/',
        publisher: 'Arquivo Nacional',
      },
      {
        title: 'Portal do Arquivo Nacional (gov.br)',
        url: 'https://www.gov.br/arquivonacional',
        publisher: 'Arquivo Nacional',
      },
    ],
  },
  {
    num: 5,
    file: 'docs/artigos/005-torneira-pingando-troque-o-vedante.md',
    publishedAt: '2025-01-10T12:00:00.000Z',
    targetQuestion: 'Como consertar uma torneira pingando trocando o vedante (courinho)?',
    stepsBlock: {
      blockType: 'steps',
      title: 'Resumo rápido dos 6 passos para trocar o vedante em 20 minutos',
      items: [
        {
          title: 'Passo 1: Fechar registro de água e aliviar pressão (2 min)',
          description: 'Feche o registro do cômodo ou o geral, abra o bico até parar toda a água e tampe o ralo da pia.',
        },
        {
          title: 'Passo 2: Retirar tampinha e soltar o volante (3 min)',
          description: 'Levante a tampa com chave de fenda fina protegida por pano, desrosqueie o parafuso central e puxe o volante reto.',
        },
        {
          title: 'Passo 3: Desrosquear o mecanismo MVS sem riscar o cromo (4 min)',
          description: 'Envolva o sextavado com pano limpo e gire a chave inglesa no sentido anti-horário com firmeza controlada.',
        },
        {
          title: 'Passo 4: Trocar o vedante (courinho) e limpar a sede (4 min)',
          description: 'Substitua a borracha gasta por uma nova na medida exata e limpe areia ou calcário dentro do corpo da torneira.',
        },
        {
          title: 'Passo 5: Remontar o mecanismo meio aberto sem forçar (4 min)',
          description: 'Abra levemente a haste antes de rosquear o castelo de volta, dê aperto moderado e recoloque o volante.',
        },
        {
          title: 'Passo 6: Reabrir registro e fazer o teste do papel seco (3 min)',
          description: 'Abra o registro devagar, deixe correr 30 segundos, feche suavemente, seque tudo e confirme com papel toalha após 5 minutos.',
        },
      ],
    },
    sources: [
      {
        title: 'Sabesp: Dicas de uso consciente e teste de vazamentos',
        url: 'https://www.sabesp.com.br/',
        publisher: 'Sabesp',
      },
      {
        title: 'Deca: Produtos e mecanismos de reposição MVS/MVC',
        url: 'https://www.deca.com.br/',
        publisher: 'Deca',
      },
      {
        title: 'Ministério de Minas e Energia: Como evitar acidentes elétricos em casa',
        url: 'https://www.gov.br/mme/pt-br/assuntos/noticias/julho-26/saiba-como-evitar-acidentes-eletricos-dentro-de-casa',
        publisher: 'MME',
      },
      {
        title: 'Corpo de Bombeiros: Segurança em ambientes domésticos',
        url: 'https://www.ba.gov.br/bombeiros/ambientes-domesticos',
        publisher: 'CBMBA',
      },
    ],
  },
  {
    num: 6,
    file: 'docs/artigos/006-abelhas-sem-ferrao-para-iniciantes.md',
    publishedAt: '2025-01-12T12:00:00.000Z',
    targetQuestion: 'O que são abelhas sem ferrão para iniciantes e como começar em casa?',
    sources: [
      {
        title: 'Embrapa: Meliponicultura: 500 perguntas e 500 respostas',
        url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1163928/2/500P500R-Meliponicultura.pdf',
        publisher: 'Embrapa',
      },
      {
        title: 'Embrapa: Manejo de colônias de abelhas-sem-ferrão',
        url: 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/977102',
        publisher: 'Embrapa',
      },
      {
        title: 'Embrapa: Meliponicultura: criação de abelhas sem ferrão',
        url: 'https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409474/meliponicultura-criacao-de-abelhas-sem-ferrao',
        publisher: 'Embrapa',
      },
    ],
  },
]

for (const pillar of pillars) {
  const data = parseMarkdownArticle(pillar.file, pillar)
  const found = await payload.find({
    collection: 'articles',
    locale: 'pt',
    where: { slug: { equals: data.slug } },
    limit: 1,
    overrideAccess: true,
  })
  if (!found.docs[0]) {
    throw new Error(`Artigo #${pillar.num} não encontrado no Payload: ${data.slug}`)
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
  console.log('PILLAR_PUBLISHED:', {
    num: pillar.num,
    id: updated.id,
    slug: updated.slug,
    publishedAt: updated.publishedAt,
    entities: data.entities.length,
    blocks: data.content.length,
  })
}

process.exit(0)
