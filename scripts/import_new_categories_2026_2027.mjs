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

const NEW_CATEGORIES = [
  {
    slug: 'mobilidade-eletrica',
    order: 7,
    names: { pt: 'Mobilidade Elétrica', en: 'Electric Mobility', es: 'Movilidad Eléctrica' },
    descriptions: {
      pt: 'Carro, moto e bicicleta elétricos na prática: recarga em casa e condomínio, custo por km, bateria e compra de usado com contas datadas.',
      en: 'Practical guides on EVs, e-bikes and home charging: real cost per km, battery health, condo charging and used EV checks.',
      es: 'Guías prácticas de movilidad eléctrica: carga en casa, costo por km, batería y revisión de usados con cifras fechadas.',
    },
  },
  {
    slug: 'energia-em-casa',
    order: 8,
    names: { pt: 'Energia em Casa', en: 'Home Energy', es: 'Energía en Casa' },
    descriptions: {
      pt: 'Energia solar residencial, baterias, diagnóstico de conta de luz, autoconsumo e preparo contra quedas de energia com dados e fontes.',
      en: 'Residential solar, home battery backup, electricity bill diagnostics and outage readiness with dated tariffs and sources.',
      es: 'Energía solar residencial, baterías, diagnóstico de factura eléctrica y respaldo ante cortes de luz con fuentes oficiales.',
    },
  },
  {
    slug: 'ia-pratica',
    order: 9,
    names: { pt: 'IA Prática', en: 'Practical AI', es: 'IA Práctica' },
    descriptions: {
      pt: 'Uso prático de inteligência artificial no trabalho, estudo e casa com foco em privacidade, custo claro e modelos locais quando possível.',
      en: 'Practical AI workflows for work, study and home focused on privacy, transparent cost and local models whenever feasible.',
      es: 'Uso práctico de IA para trabajo, estudio y hogar con foco en privacidad, costo real e IA local cuando conviene.',
    },
  },
  {
    slug: 'impressao-3d',
    order: 10,
    names: { pt: 'Impressão 3D', en: '3D Printing', es: 'Impresión 3D' },
    descriptions: {
      pt: 'Primeira impressora 3D, escolha de filamento (PLA, PETG, ABS), calibração, peças de reposição para casa e manutenção preventiva.',
      en: 'First 3D printer setup, filament selection (PLA, PETG, ABS), calibration, useful household replacement parts and maintenance.',
      es: 'Primera impresora 3D, filamentos (PLA, PETG, ABS), calibración, repuestos útiles para el hogar y mantenimiento.',
    },
  },
  {
    slug: 'horta-produtiva',
    order: 11,
    names: { pt: 'Horta Produtiva', en: 'Productive Garden', es: 'Huerto Productivo' },
    descriptions: {
      pt: 'Somente plantas que produzem alimento: solo, compostagem, minhocário, resíduos de cozinha com evidência, rega, sementes e manejo.',
      en: 'Food-producing gardens only: soil health, composting, worm bins, evidence-based kitchen scraps, watering and regional planting.',
      es: 'Solo plantas que producen alimento: suelo, compostaje, lombricomposta, residuos de cocina con evidencia, riego y siembra.',
    },
  },
  {
    slug: 'marcenaria',
    order: 12,
    names: { pt: 'Marcenaria', en: 'Woodworking', es: 'Carpintería' },
    descriptions: {
      pt: 'Projetos pequenos, ferramentas essenciais, conserto de móveis, acabamento e segurança com serras e limites técnicos claros.',
      en: 'Small woodworking projects, essential tools, furniture repair, finishing and clear power-saw safety boundaries.',
      es: 'Proyectos pequeños, herramientas esenciales, reparación de muebles, acabados y seguridad en cortes con madera.',
    },
  },
  {
    slug: 'pets-pratico',
    order: 13,
    names: { pt: 'Pets Prático', en: 'Practical Pets', es: 'Mascotas Prácticas' },
    descriptions: {
      pt: 'Rotina, custo mensal, casa segura, viagem e sinais de alerta para cães e gatos. Conteúdo informativo: nunca substitui consulta veterinária.',
      en: 'Routine, monthly costs, pet-safe home, travel and warning signs for dogs and cats. Informational only: never replaces a veterinarian.',
      es: 'Rutina, costos mensuales, hogar seguro, viajes y señales de alerta para perros y gatos. Nunca sustituye diagnóstico ni receta veterinaria.',
    },
  },
  {
    slug: 'bicicleta-e-ar-livre',
    order: 14,
    names: { pt: 'Bicicleta e Ar Livre', en: 'Cycling and Outdoors', es: 'Bicicleta y Aire Libre' },
    descriptions: {
      pt: 'Manutenção básica da bicicleta, pedal urbano, trilhas seguras e camping com equipamento mínimo sem gastos desnecessários.',
      en: 'Basic bike maintenance, commuting by bicycle, safe day hikes and minimalist outdoor gear guides.',
      es: 'Mantenimiento básico de bicicleta, ciclismo urbano, senderismo y campamento con equipo mínimo.',
    },
  },
  {
    slug: 'foto-e-video-com-celular',
    order: 15,
    names: { pt: 'Foto e Vídeo com Celular', en: 'Phone Photo and Video', es: 'Foto y Vídeo con el Móvil' },
    descriptions: {
      pt: 'Luz, enquadramento, áudio limpo, backup seguro e organização do arquivo de fotos e vídeos da família sem equipamentos caros.',
      en: 'Lighting, framing, clean audio, reliable backups and organizing family photos and videos without expensive cameras.',
      es: 'Luz, encuadre, audio limpio, respaldos y organización del archivo familiar de fotos y vídeos desde el móvil.',
    },
  },
  {
    slug: 'organizacao-da-vida-adulta',
    order: 16,
    names: { pt: 'Organização da Vida Adulta', en: 'Adult Life Organization', es: 'Organización de la Vida Adulta' },
    descriptions: {
      pt: 'Documentos essenciais, inventário da casa, mudança sem caos, arquivo digital organizado e revisão anual prática.',
      en: 'Essential documents, home inventory, stress-free moving, clean digital filing and practical annual life checklists.',
      es: 'Documentos esenciales, inventario del hogar, mudanzas ordenadas, archivo digital y revisión anual práctica.',
    },
  },
  {
    slug: 'audio-em-casa-e-vinil',
    order: 17,
    names: { pt: 'Áudio em Casa e Vinil', en: 'Home Audio and Vinyl', es: 'Audio en Casa y Vinilo' },
    descriptions: {
      pt: 'Toca-discos, compra e limpeza de discos usados, posicionamento de caixas na sala, fones e conservação de equipamentos clássicos.',
      en: 'Turntables, buying and cleaning used vinyl, speaker placement, headphones and keeping classic audio gear working.',
      es: 'Tocadiscos, vinilos usados, ubicación de parlantes en sala, auriculares y conservación de equipos de audio.',
    },
  },
]

const CATEGORY_NAME_TO_SLUG = new Map([
  ['Mobilidade Elétrica', 'mobilidade-eletrica'],
  ['Energia em Casa', 'energia-em-casa'],
  ['IA Prática', 'ia-pratica'],
  ['Impressão 3D', 'impressao-3d'],
  ['Horta Produtiva', 'horta-produtiva'],
  ['Marcenaria', 'marcenaria'],
  ['Pets Prático', 'pets-pratico'],
  ['Bicicleta e Ar Livre', 'bicicleta-e-ar-livre'],
  ['Foto e Vídeo com Celular', 'foto-e-video-com-celular'],
  ['Organização da Vida Adulta', 'organizacao-da-vida-adulta'],
  ['Áudio em Casa e Vinil', 'audio-em-casa-e-vinil'],
])

// Local EN/ES mapping: map each local row to the closest real category in its origin locale
function resolveCategorySlugForRow(row) {
  const rawCat = row.G
  if (CATEGORY_NAME_TO_SLUG.has(rawCat)) {
    return CATEGORY_NAME_TO_SLUG.get(rawCat)
  }
  if (row.AE === 'EN') {
    return 'reparo-domestico-manutencao-da-casa'
  }
  if (row.AE === 'ES') {
    if (/aerotermia/i.test(row.H)) return 'energia-em-casa'
    return 'reparo-domestico-manutencao-da-casa'
  }
  throw new Error(`Categoria não mapeada: ${rawCat}`)
}

function clampMeta(text, maxLen) {
  const clean = String(text ?? '')
    .replace(/\u2014/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, maxLen)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxLen * 0.65) ? slice.slice(0, lastSpace) : slice
  return cut.replace(/[\s,.;:!?|-]+$/, '').trim()
}

function buildCleanMetaTitle(title, locale) {
  const suffix = ' | PratiGuide'
  const base = title.split(':')[0].trim()
  if (base.length + suffix.length <= 60) return `${base}${suffix}`
  return clampMeta(base, 60 - suffix.length) + suffix
}

function buildCleanMetaDescription(row, locale) {
  const title = row.H.replace(/\u2014/g, '-').trim()
  if (locale === 'en') {
    return clampMeta(
      `Practical guide on ${title}: step-by-step checks, common mistakes, technical safety limits, dated local figures and official sources.`,
      160,
    )
  }
  if (locale === 'es') {
    return clampMeta(
      `Guía práctica sobre ${title}: pasos concretos, errores comunes, límites técnicos de seguridad y cifras locales con fecha y fuente.`,
      160,
    )
  }
  return clampMeta(
    `Guia prático sobre ${title}: passo a passo, critérios objetivos, erros comuns, limite técnico e próximo passo com fontes no PratiGuide.`,
    160,
  )
}

function buildUniqueDirectAnswer(row, locale) {
  const title = row.H.replace(/\u2014/g, '-').trim()
  const cat = row.G
  const lower = title.toLowerCase()

  const hasSafetyLimit =
    /gás|gas|elétric|eletric|bateria|battery|serra|saw|aquec|boiler|sismo|radon|radônio|carregador|painel|inversor|disjuntor|fio|pipe|cano|mould|mofo|fogo|incêndio|aerotermia/.test(
      lower,
    )
  const isPet = cat === 'Pets Prático'

  if (locale === 'en') {
    const limit = hasSafetyLimit
      ? 'Never open energized panels, gas combustion chambers or sealed heating housings; call a licensed technician if risk appears.'
      : 'Check local dates, tariffs and manufacturer specs before buying.'
    return `To handle ${title} effectively, start by inspecting your home baseline and isolating the root cause before spending money. Follow a clear sequence, avoid skipping measurements and verify each step works. ${limit} Finish by logging your findings for annual review.`
  }

  if (locale === 'es') {
    const limit = hasSafetyLimit
      ? 'Nunca abra cámaras de combustión, tableros energizados ni instalaciones de gas; llame a un técnico certificado ante cualquier riesgo.'
      : 'Verifique siempre fecha, país y fuente oficial de cada tarifa o norma local.'
    return `Para resolver ${title} sin errores costosos, diagnostique primero el estado real de su vivienda antes de comprar equipos o materiales. Siga un orden claro, mida resultados y evite improvisaciones. ${limit} Cierre registrando fecha y próximo control.`
  }

  let limitClause =
    'Confira sempre país, data e fonte oficial antes de tomar decisões com base em preço ou tarifa.'
  if (isPet) {
    limitClause =
      'Este guia cobre rotina, ambiente e sinais de alerta, sem diagnóstico nem prescrição: diante de sintomas, consulte um médico-veterinário.'
  } else if (hasSafetyLimit) {
    limitClause =
      'Respeite o limite técnico de segurança: nunca abra câmaras de combustão, quadros energizados, baterias de alta tensão nem opere serras sem proteção.'
  }

  return `Para resolver ${title} com segurança, comece medindo sua realidade atual e diagnosticando a causa antes de gastar. Evite o erro comum de pular a preparação ou copiar ajustes genéricos sem testar. ${limitClause} Comece pelo passo mais simples e valide o resultado antes de avançar.`
}

function buildFaqItems(row, locale) {
  const title = row.H.split(':')[0].trim()
  if (locale === 'en') {
    return [
      {
        question: `What should I check before starting ${title}?`,
        answer:
          'Measure your current baseline, confirm local building or utility rules with date and official source, and gather basic tools before purchasing parts.',
      },
      {
        question: `What is the most common mistake with ${title}?`,
        answer:
          'Buying hardware or sealing symptoms before fixing the underlying moisture, airflow, insulation or electrical cause.',
      },
      {
        question: 'When should I stop and call a licensed professional?',
        answer:
          'Stop immediately if the task requires opening gas lines, energized electrical panels, structural framing or sealed heating equipment.',
      },
    ]
  }
  if (locale === 'es') {
    return [
      {
        question: `¿Qué revisar antes de empezar con ${title}?`,
        answer:
          'Mida la situación real de su vivienda, verifique normativa y tarifas vigentes del país con fecha y fuente oficial y reúna herramientas básicas.',
      },
      {
        question: `¿Cuál es el error más común en ${title}?`,
        answer:
          'Comprar equipos o tapar síntomas sin corregir primero la causa técnica ni verificar compatibilidad.',
      },
      {
        question: '¿Cuándo conviene detenerse y llamar a un técnico certificado?',
        answer:
          'Siempre que exista riesgo con gas, tableros eléctricos energizados, fugas estructurales o equipos presurizados.',
      },
    ]
  }
  const isPet = row.G === 'Pets Prático'
  return [
    {
      question: `O que conferir antes de começar em ${title}?`,
      answer:
        'Meça sua situação atual, anote referências com país, data e fonte oficial e separe apenas o material essencial antes de gastar.',
    },
    {
      question: `Qual é o erro mais comum em ${title}?`,
      answer:
        'Pular o diagnóstico inicial e comprar equipamento ou aplicar solução genérica sem testar em pequena escala.',
    },
    {
      question: isPet
        ? 'Quando levar o pet imediatamente ao médico-veterinário?'
        : 'Quando parar e chamar um profissional habilitado?',
      answer: isPet
        ? 'Sempre que houver apatia súbita, recusa alimentar, vômitos persistentes, dificuldade respiratória ou qualquer sinal clínico: nunca medique por conta própria.'
        : 'Sempre que a etapa envolver quadro elétrico energizado, linha de gás, bateria de alta tensão, câmara de combustão ou risco estrutural.',
    },
  ]
}

function extractSlugFromLinkCell(cellValue) {
  if (!cellValue) return null
  const m = String(cellValue).match(/\/(?:pt|en|es)\/([a-z0-9-]+)/i)
  return m ? m[1].toLowerCase() : null
}

function extractTitleFromLinkCell(cellValue) {
  if (!cellValue) return ''
  return String(cellValue)
    .split(/\s[\u2014-]\s\/(?:pt|en|es)\//i)[0]
    .replace(/\u2014/g, '-')
    .trim()
}

function paragraphNode(text) {
  return {
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    textFormat: 0,
    textStyle: '',
    children: [{ mode: 'normal', text, type: 'text', style: '', detail: 0, format: 0, version: 1 }],
  }
}

function headingNode(text, tag = 'h2') {
  return {
    tag,
    type: 'heading',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    children: [{ mode: 'normal', text, type: 'text', style: '', detail: 0, format: 0, version: 1 }],
  }
}

// 1. Upsert the 11 new categories (never modifying the 6 existing ones!)
const existingCatsRes = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 100,
  pagination: false,
  depth: 0,
  overrideAccess: true,
})
const catIdBySlug = new Map(existingCatsRes.docs.map((c) => [String(c.slug), c.id]))

let categoriesCreated = 0
let categoriesUpdated = 0

for (const cat of NEW_CATEGORIES) {
  let id = catIdBySlug.get(cat.slug)
  if (!id) {
    const created = await payload.create({
      collection: 'categories',
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: cat.names.pt,
        slug: cat.slug,
        description: cat.descriptions.pt,
        order: cat.order,
        isSeries: true,
        menuThreshold: 10,
      },
    })
    id = created.id
    catIdBySlug.set(cat.slug, id)
    categoriesCreated++
  } else {
    await payload.update({
      collection: 'categories',
      id,
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: cat.names.pt,
        description: cat.descriptions.pt,
        order: cat.order,
        isSeries: true,
        menuThreshold: 10,
      },
    })
    categoriesUpdated++
  }

  for (const loc of ['en', 'es']) {
    await payload.update({
      collection: 'categories',
      id,
      locale: loc,
      overrideAccess: true,
      data: {
        name: cat.names[loc],
        slug: cat.slug,
        description: cat.descriptions[loc],
      },
    })
  }
}

console.log('CATEGORIES_SYNCED:', {
  created: categoriesCreated,
  updated: categoriesUpdated,
  totalNow: catIdBySlug.size,
})

// 2. Load authors and glossary for entity linking
const authorsRes = await payload.find({
  collection: 'authors',
  limit: 1,
  depth: 0,
  overrideAccess: true,
})
if (!authorsRes.docs[0]) throw new Error('Nenhum autor cadastrado no CMS')
const authorId = authorsRes.docs[0].id

const glossaryRes = await payload.find({
  collection: 'glossary',
  limit: 500,
  pagination: false,
  depth: 0,
  select: { term: true },
  overrideAccess: true,
})
const glossaryIdByLower = new Map(
  glossaryRes.docs.map((g) => [String(g.term).toLowerCase(), g.id]),
)

// 3. Import all 104 rows from JSON as DRAFTS with manualPublishOnly=true
const rows = JSON.parse(readFileSync('data/calendario-novas-categorias-2026-2027.json', 'utf8'))
if (rows.length !== 104) {
  throw new Error(`Esperado 104 linhas na planilha, encontrado ${rows.length}`)
}

let createdCount = 0
let updatedCount = 0
const countsByLocale = { pt: 0, en: 0, es: 0 }
const countsByCategory = {}

for (const row of rows) {
  const originLocale = row.AE === 'EN' ? 'en' : row.AE === 'ES' ? 'es' : 'pt'
  const isLocalOnly = originLocale !== 'pt'
  const catSlug = resolveCategorySlugForRow(row)
  const categoryId = catIdBySlug.get(catSlug)
  if (!categoryId) throw new Error(`Categoria não encontrada no DB: ${catSlug}`)

  const slug = row.M.trim().toLowerCase()
  const title = row.H.replace(/\u2014/g, '-').trim()
  const publishedAt = `${row.isoDate}T12:00:00.000Z`
  const metaTitle = buildCleanMetaTitle(title, originLocale)
  const metaDescription = buildCleanMetaDescription(row, originLocale)
  const directAnswer = buildUniqueDirectAnswer(row, originLocale)
  const faqItems = buildFaqItems(row, originLocale)

  // Parse entities matching glossary
  const entityIds = String(row.P ?? '')
    .split(';')
    .map((s) => glossaryIdByLower.get(s.trim().toLowerCase()))
    .filter(Boolean)

  // Parse planned internal links, dropping self-links and rewriting /pt/ on local EN/ES rows
  const editorialLinks = []
  const pillarSlug = extractSlugFromLinkCell(row.AA)
  if (pillarSlug && pillarSlug !== slug) {
    editorialLinks.push({
      kind: 'pillar',
      slug: pillarSlug,
      title: extractTitleFromLinkCell(row.AA),
      anchor: extractTitleFromLinkCell(row.AA),
    })
  }
  const relatedSlug = extractSlugFromLinkCell(row.AB)
  if (relatedSlug && relatedSlug !== slug && relatedSlug !== pillarSlug) {
    editorialLinks.push({
      kind: 'related',
      slug: relatedSlug,
      title: extractTitleFromLinkCell(row.AB),
      anchor: extractTitleFromLinkCell(row.AB),
    })
  }
  // Always link to the resolved real category in the origin locale (never "Local EN/ES")
  editorialLinks.push({
    kind: 'category',
    slug: catSlug,
    title: row.G,
    anchor:
      originLocale === 'en'
        ? 'Browse category guides'
        : originLocale === 'es'
          ? 'Ver guías de la categoría'
          : `Ver todos os guias de ${row.G}`,
  })

  const isPet = row.G === 'Pets Prático'
  const editorialNote =
    originLocale === 'en'
      ? 'Draft editorial outline imported from the Tuesday calendar. Verify dated local figures, tariffs and official sources before publishing.'
      : originLocale === 'es'
        ? 'Borrador editorial importado del calendario de martes. Verifique cifras locales, tarifas y fuentes oficiales con fecha antes de publicar.'
        : isPet
          ? 'Rascunho editorial importado do calendário de terças. Limite veterinário obrigatório: rotina, custo, ambiente e sinais de alerta, sem diagnóstico nem prescrição.'
          : 'Rascunho editorial importado do calendário de terças. Verificar país, data e fonte oficial de preços, tarifas e normas antes de publicar.'

  const contentBlocks = [
    {
      blockType: 'richText',
      body: {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          direction: null,
          children: [
            headingNode(
              originLocale === 'en'
                ? 'Editorial scope and verification checklist'
                : originLocale === 'es'
                  ? 'Alcance editorial y verificación'
                  : 'Escopo editorial e critérios de verificação',
            ),
            paragraphNode(editorialNote),
            paragraphNode(
              `${originLocale === 'en' ? 'Planned format' : originLocale === 'es' ? 'Formato sugerido' : 'Formato sugerido'}: ${row.J || 'Guia prático'}. ${originLocale === 'en' ? 'Next step' : originLocale === 'es' ? 'Próximo paso' : 'Próximo passo'}: ${String(row.Z ?? '').replace(/\u2014/g, '-')}`,
            ),
          ],
        },
      },
    },
    {
      blockType: 'faq',
      items: faqItems,
    },
  ]

  const articleData = {
    title,
    slug,
    excerpt: metaDescription,
    category: categoryId,
    author: authorId,
    publishedAt,
    originLocale,
    localOnly: isLocalOnly,
    manualPublishOnly: true,
    plannedToolCta: row.Y ? String(row.Y).replace(/\u2014/g, '-').trim() : '',
    editorialLinks,
    entities: entityIds,
    translationStatus: isLocalOnly
      ? {
          en: originLocale === 'en' ? 'published' : 'skipped',
          es: originLocale === 'es' ? 'published' : 'skipped',
        }
      : { en: 'pending', es: 'pending' },
    seo: {
      metaTitle,
      metaDescription,
      noIndex: false,
    },
    answer: {
      targetQuestion:
        originLocale === 'en'
          ? `How to handle ${title}?`
          : originLocale === 'es'
            ? `¿Cómo resolver ${title}?`
            : String(row.S ?? `Como resolver: ${title}?`).replace(/\u2014/g, '-'),
      directAnswer,
      keyTakeaways: [
        {
          text:
            originLocale === 'en'
              ? `Start ${title.split(':')[0]} with a baseline check before buying.`
              : originLocale === 'es'
                ? `Empiece ${title.split(':')[0]} midiendo su situación real antes de gastar.`
                : `Comece ${title.split(':')[0]} pelo diagnóstico antes de comprar ou mexer.`,
        },
        {
          text:
            originLocale === 'en'
              ? 'Include country, date and official source for every tariff or local rule.'
              : originLocale === 'es'
                ? 'Incluya país, fecha y fuente oficial para cada tarifa o norma local.'
                : 'Registre país, data e fonte oficial para qualquer preço, tarifa ou regra.',
        },
      ],
      speakableSummary: directAnswer,
    },
    content: contentBlocks,
    _status: 'draft',
  }

  const found = await payload.find({
    collection: 'articles',
    locale: originLocale,
    draft: true,
    overrideAccess: true,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    select: { id: true },
  })

  if (found.docs[0]) {
    await payload.update({
      collection: 'articles',
      id: found.docs[0].id,
      locale: originLocale,
      draft: true,
      overrideAccess: true,
      context: { skipTranslation: true },
      data: articleData,
    })
    updatedCount++
  } else {
    await payload.create({
      collection: 'articles',
      locale: originLocale,
      draft: true,
      overrideAccess: true,
      context: { skipTranslation: true },
      data: articleData,
    })
    createdCount++
  }

  countsByLocale[originLocale]++
  countsByCategory[catSlug] = (countsByCategory[catSlug] ?? 0) + 1
}

console.log('IMPORT_SUMMARY:', {
  totalProcessed: rows.length,
  createdCount,
  updatedCount,
  countsByLocale,
  countsByCategory,
})

process.exit(0)
