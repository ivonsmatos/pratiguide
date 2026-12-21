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

const categories = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 20,
  depth: 0,
  overrideAccess: true,
})
const catIdBySlug = new Map(categories.docs.map((c) => [String(c.slug), c.id]))

const TOOLS_TO_PUBLISH = [
  {
    component: 'paint',
    type: 'calculator',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    locales: {
      pt: {
        name: 'Calculadora de Tinta: litros e latas por parede',
        slug: 'calculadora-de-tinta',
        seo: {
          metaTitle: 'Calculadora de tinta: litros e latas certas | PratiGuide',
          metaDescription:
            'Calcule quantos litros de tinta e quantas latas de 18 L, 3,6 L ou 0,9 L comprar conforme área, demãos, rendimento e margem de sobra.',
        },
        answer: {
          directAnswer:
            'Para calcular tinta sem sobrar nem faltar, multiplique a área líquida das paredes (descontando portas e janelas) pelo número de demãos, divida pelo rendimento em m²/L da lata e some 10% de margem. Use a calculadora abaixo para ver a combinação exata de latas de 18 L, 3,6 L e 0,9 L.',
        },
        faq: [
          {
            question: 'Quantos metros quadrados rende 1 litro de tinta?',
            answer:
              'Tintas acrílicas padrão rendem em média 10 m² por litro em uma demão sobre parede selada. Tintas premium chegam a 12 a 14 m²/L, enquanto superfícies porosas, texturas ou reboco novo consomem mais (cerca de 7 a 8 m²/L).',
          },
          {
            question: 'Quantas demãos são necessárias para cobrir uma parede?',
            answer:
              'Para repintura em cor parecida, 2 demãos geralmente bastam. Ao cobrir uma cor escura com tinta clara (ou pintar reboco novo com selador), planeje 3 demãos para acabamento uniforme sem manchas.',
          },
          {
            question: 'Devo sempre descontar portas e janelas da conta?',
            answer:
              'Sim, quando houver aberturas grandes como janelas largas ou portas de varanda. Uma porta padrão tem cerca de 1,7 m²; descontar aberturas evita comprar um galão inteiro à toa em quartos pequenos.',
          },
        ],
      },
      en: {
        name: 'Paint Calculator: Liters and Cans per Wall',
        slug: 'paint-calculator',
        seo: {
          metaTitle: 'Paint Calculator: Exact Liters and Cans | PratiGuide',
          metaDescription:
            'Estimate exact paint liters and optimal 18 L, 3.6 L and 0.9 L can combinations from wall area, coats, paint yield and safety margin.',
        },
        answer: {
          directAnswer:
            'Multiply net wall area (total area minus doors and windows) by the number of coats, divide by your paint yield in m²/L and add a 10% safety margin. Use the calculator below to get the exact liters and can breakdown before shopping.',
        },
        faq: [
          {
            question: 'How much area does 1 liter of wall paint cover?',
            answer:
              'Standard acrylic interior paint covers roughly 10 m² per liter per coat on a primed wall. Premium paints reach 12 to 14 m²/L, while textured or porous surfaces drop to around 8 m²/L.',
          },
          {
            question: 'How many coats should I plan for?',
            answer:
              'Two coats cover most repaints over similar shades. When switching from a dark color to light paint or painting fresh plaster, budget for three coats.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Pintura: litros y latas por pared',
        slug: 'calculadora-de-pintura',
        seo: {
          metaTitle: 'Calculadora de pintura: litros y latas | PratiGuide',
          metaDescription:
            'Calcule litros exactos de pintura y la combinación ideal de latas de 18 L, 3,6 L y 0,9 L según área, manos, rendimiento y margen.',
        },
        answer: {
          directAnswer:
            'Multiplique el área neta de las paredes (descontando puertas y ventanas) por la cantidad de manos, divida por el rendimiento en m²/L y sume un 10% de margen. Use la calculadora abajo para ver exactamente qué latas comprar.',
        },
        faq: [
          {
            question: '¿Cuántos metros cuadrados rinde 1 litro de pintura?',
            answer:
              'Una pintura acrílica estándar rinde cerca de 10 m² por litro por mano sobre pared sellada. Pinturas premium llegan a 12 o 14 m²/L, mientras que paredes con textura bajan a unos 8 m²/L.',
          },
          {
            question: '¿Cuántas manos necesito calcular?',
            answer:
              'Para repintar sobre un tono parecido bastan 2 manos. Si cubre un color oscuro con blanco o pinta pared nueva, calcule 3 manos.',
          },
        ],
      },
    },
  },
  {
    component: 'bee-hive',
    type: 'calculator',
    categorySlug: 'meliponicultura-abelhas-sem-ferrao',
    locales: {
      pt: {
        name: 'Calculadora de Caixa Racional: medidas INPA e Nordestina',
        slug: 'calculadora-caixa-abelha',
        seo: {
          metaTitle: 'Calculadora de caixa racional INPA e Nordestina | PratiGuide',
          metaDescription:
            'Veja o modelo recomendado (INPA ou Nordestina), medidas internas em cm, volume do ninho e espessura de madeira para jataí, mandaçaia e uruçu.',
        },
        answer: {
          directAnswer:
            'A caixa racional certa depende do porte da espécie nativa, do clima local e do espaço disponível: jataí e mirim vão melhor em caixas INPA compactas (10 a 12 cm internos), enquanto mandaçaia e uruçu exigem 18 a 20 cm internos e madeira de 3 a 4 cm. Selecione abaixo para gerar a ficha de marcenaria.',
        },
        faq: [
          {
            question: 'Qual a diferença entre medida interna e medida externa da caixa?',
            answer:
              'As abelhas precisam do volume interno correto para manter o ninho aquecido. Ao mandar cortar na marcenaria, some sempre duas vezes a espessura da madeira à medida interna para saber o tamanho externo final.',
          },
          {
            question: 'Posso usar madeira fina de 1,5 cm em região fria?',
            answer:
              'Não é recomendado. Madeira fina perde calor rápido nas madrugadas frias e obriga a colônia a consumir muito mel para sobreviver. Em climas frios, use pelo menos 2,5 cm para jataí e 3,5 a 4 cm para mandaçaia e uruçu.',
          },
        ],
      },
      en: {
        name: 'Stingless Bee Hive Calculator: INPA and Northeastern Sizes',
        slug: 'stingless-bee-hive-calculator',
        seo: {
          metaTitle: 'Stingless Bee Hive Box Calculator (INPA) | PratiGuide',
          metaDescription:
            'Find exact internal INPA and Northeastern hive box dimensions, nest volume and wood thickness for Jatai, Mandacaia and Urucu bees.',
        },
        answer: {
          directAnswer:
            'Choosing the right rational hive box depends on native species size, winter climate and space: small bees like Jatai thrive in compact 12×12 cm INPA modules, while larger Melipona species need 18 to 20 cm internal width and 3 to 4 cm thick wood.',
        },
        faq: [
          {
            question: 'Should I measure internal or external hive dimensions?',
            answer:
              'Always build to exact internal dimensions so the colony can thermoregulate efficiently. External dimensions equal internal width plus twice the board thickness.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Caja Racional: medidas INPA y Nordestina',
        slug: 'calculadora-caja-abejas',
        seo: {
          metaTitle: 'Calculadora de caja racional INPA para abejas | PratiGuide',
          metaDescription:
            'Obtenga medidas internas exactas en cm, volumen del nido y espesor de madera para cajas INPA y Nordestina según cada especie nativa.',
        },
        answer: {
          directAnswer:
            'La caja racional adecuada depende del tamaño de la especie nativa, el clima y el espacio: jataí y mirim rinden mejor en cajas INPA de 10 a 12 cm internos, mientras que mandaçaia y uruçu requieren 18 a 20 cm y madera de 3 a 4 cm.',
        },
        faq: [
          {
            question: '¿Las medidas de referencia son internas o externas?',
            answer:
              'Siempre internas, porque definen el volumen térmico real del nido. Para el corte exterior, sume el doble del espesor de la madera.',
          },
        ],
      },
    },
  },
  {
    component: 'genealogy',
    type: 'calculator',
    categorySlug: 'genealogia-historia-da-familia',
    locales: {
      pt: {
        name: 'Gerador de Citação Genealógica e Datas Históricas',
        slug: 'gerador-citacao-genealogica',
        seo: {
          metaTitle: 'Gerador de citação genealógica e datas | PratiGuide',
          metaDescription:
            'Monte citações verificáveis de livros de batismo, cartórios e jornais antigos e calcule a janela de nascimento pela idade no documento.',
        },
        answer: {
          directAnswer:
            'Uma boa citação genealógica permite que outra pessoa encontre exatamente a mesma folha daqui a 30 anos, informando local, acervo, evento, data, livro, folha e termo. Use o gerador abaixo para padronizar suas fontes e calcular a janela de nascimento pela idade declarada.',
        },
        faq: [
          {
            question: 'Por que a calculadora de nascimento sugere margem de 2 anos para mais e para menos?',
            answer:
              'Em registros civis e paroquiais antigos, a idade declarada no casamento ou no óbito frequentemente errava em 1 a 3 anos porque muitos declarantes não tinham certidão de nascimento em mãos.',
          },
          {
            question: 'O que não pode faltar em uma citação de livro de batismo?',
            answer:
              'Informe sempre município/estado, nome da paróquia, tipo de livro (Batismos), número do livro, folha (frente ou verso), data do termo e link ou número do filme digitalizado.',
          },
        ],
      },
      en: {
        name: 'Genealogy Citation Generator & Birth Year Calculator',
        slug: 'genealogy-citation-generator',
        seo: {
          metaTitle: 'Genealogy Citation & Birth Year Calculator | PratiGuide',
          metaDescription:
            'Generate verifiable source citations for church, civil and ship records and calculate historical birth year search windows from declared age.',
        },
        answer: {
          directAnswer:
            'A verifiable genealogy citation lists location, archive or parish, event, date, book, page and entry so any researcher can find the exact same image decades later. Use the tool below to format citations and estimate birth years from declared age.',
        },
        faq: [
          {
            question: 'Why add a ±2 year window to the estimated birth year?',
            answer:
              'Ages declared on historical marriage and death records were often estimates and regularly differed by one to three years from the actual baptism or birth year.',
          },
        ],
      },
      es: {
        name: 'Generador de Citas Genealógicas y Fechas Históricas',
        slug: 'generador-citas-genealogicas',
        seo: {
          metaTitle: 'Generador de citas genealógicas y fechas | PratiGuide',
          metaDescription:
            'Cree citas verificables de libros parroquiales, registros civiles y periódicos y calcule el rango de nacimiento según edad declarada.',
        },
        answer: {
          directAnswer:
            'Una cita genealógica verificable incluye lugar, archivo o parroquia, evento, fecha, libro, folio y asiento para que cualquier investigador vuelva a la misma imagen. Use la herramienta abajo para armar citas y estimar años de nacimiento.',
        },
        faq: [
          {
            question: '¿Por qué usar un margen de ±2 años al buscar nacimientos?',
            answer:
              'En actas antiguas de matrimonio o defunción, la edad declarada solía ser aproximada y variar entre uno y tres años respecto al nacimiento real.',
          },
        ],
      },
    },
  },
]

for (const toolDef of TOOLS_TO_PUBLISH) {
  const categoryId = catIdBySlug.get(toolDef.categorySlug) ?? null
  const existing = await payload.find({
    collection: 'tools',
    locale: 'pt',
    draft: true,
    overrideAccess: true,
    where: { component: { equals: toolDef.component } },
    limit: 1,
    depth: 0,
  })

  let toolId
  if (existing.docs[0]) {
    toolId = existing.docs[0].id
    await payload.update({
      collection: 'tools',
      id: toolId,
      locale: 'pt',
      draft: false,
      overrideAccess: true,
      data: {
        ...toolDef.locales.pt,
        type: toolDef.type,
        component: toolDef.component,
        category: categoryId,
        _status: 'published',
      },
    })
  } else {
    const created = await payload.create({
      collection: 'tools',
      locale: 'pt',
      draft: false,
      overrideAccess: true,
      data: {
        ...toolDef.locales.pt,
        type: toolDef.type,
        component: toolDef.component,
        category: categoryId,
        _status: 'published',
      },
    })
    toolId = created.id
  }

  for (const loc of ['en', 'es']) {
    await payload.update({
      collection: 'tools',
      id: toolId,
      locale: loc,
      draft: false,
      overrideAccess: true,
      data: {
        ...toolDef.locales[loc],
        type: toolDef.type,
        component: toolDef.component,
        category: categoryId,
        _status: 'published',
      },
    })
  }

  console.log('TOOL_PUBLISHED:', { id: toolId, component: toolDef.component, slugPt: toolDef.locales.pt.slug })
}

process.exit(0)
