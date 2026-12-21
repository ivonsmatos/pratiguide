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
    component: 'scam-simulator',
    type: 'checklist',
    categorySlug: 'seguranca-digital-pratica',
    locales: {
      pt: {
        name: 'Simulador de Golpes (Quiz Prático para a Família)',
        slug: 'simulador-de-golpes',
        seo: {
          metaTitle: 'Simulador de Golpes: teste seu radar | PratiGuide',
          metaDescription:
            'Treine com mensagens simuladas de falso banco, taxa de encomenda, WhatsApp e SMS para reconhecer sinais de golpe antes de clicar ou pagar.',
        },
        answer: {
          directAnswer:
            'A maioria dos golpes digitais repete três gatilhos: urgência artificial ("pague em 2 horas"), pedido de código SMS/senha ou mudança repentina de número/link fora do aplicativo oficial. Treine abaixo com 6 cenários reais simulados e compartilhe o teste com a família.',
        },
        faq: [
          {
            question: 'Por que treinar com exemplos simulados funciona melhor que só ler dicas?',
            answer:
              'Ver o texto exato que golpistas enviam por WhatsApp, SMS ou ligação cria memória visual dos sinais de alerta, reduzindo a chance de agir no impulso quando uma mensagem parecida chegar.',
          },
          {
            question: 'O quiz salva minhas respostas ou pede cadastro?',
            answer:
              'Não. Todo o simulador roda 100% no seu navegador sem login nem coleta de dados pessoais.',
          },
        ],
      },
      en: {
        name: 'Scam Simulator Quiz (Spot Phishing & Fraud Fast)',
        slug: 'scam-simulator-quiz',
        seo: {
          metaTitle: 'Scam Simulator Quiz: Spot Phishing | PratiGuide',
          metaDescription:
            'Test your scam radar on realistic bank, SMS parcel fee, WhatsApp and email scenarios and learn the exact red flags to watch for.',
        },
        answer: {
          directAnswer:
            'Most modern scams rely on three triggers: artificial urgency, requests for 6-digit SMS codes or passwords, and links outside official apps. Practice with 6 realistic scenarios below and share your score with family.',
        },
        faq: [
          {
            question: 'Does this quiz store my answers?',
            answer:
              'No. Everything runs locally in your browser with zero login or tracking.',
          },
        ],
      },
      es: {
        name: 'Simulador de Estafas (Quiz Práctico para la Familia)',
        slug: 'simulador-de-estafas',
        seo: {
          metaTitle: 'Simulador de Estafas: entrena tu radar | PratiGuide',
          metaDescription:
            'Entrena con mensajes simulados reales de banco falso, SMS aduanero y WhatsApp para detectar señales de fraude antes de pagar o hacer clic.',
        },
        answer: {
          directAnswer:
            'La mayoría de las estafas repiten tres señales: urgencia artificial, pedido de códigos SMS o contraseñas y enlaces fuera de la app oficial. Practique con 6 casos simulados y comparta el test con su familia.',
        },
        faq: [
          {
            question: '¿Este simulador guarda mis respuestas?',
            answer:
              'No. Funciona 100% en su navegador sin registro ni envío de datos.',
          },
        ],
      },
    },
  },
  {
    component: 'surname-variants',
    type: 'calculator',
    categorySlug: 'genealogia-historia-da-familia',
    locales: {
      pt: {
        name: 'Gerador de Variantes de Sobrenome para Genealogia',
        slug: 'gerador-variantes-sobrenome',
        seo: {
          metaTitle: 'Gerador de Variantes de Sobrenome | PratiGuide',
          metaDescription:
            'Gere grafias antigas e fonéticas prováveis de sobrenomes para destravar buscas no FamilySearch, listas de passageiros e cartórios.',
        },
        answer: {
          directAnswer:
            'Em registros antigos de cartórios, igrejas e portos, escrivães anotavam sobrenomes de ouvido (como Souza/Sousa, Schmitt/Schmit, Giannini/Gianini). Digite o sobrenome da família abaixo para gerar automaticamente as variantes históricas mais prováveis.',
        },
        faq: [
          {
            question: 'Por que o mesmo antepassado aparece com sobrenomes diferentes nas certidões?',
            answer:
              'Antes da padronização ortográfica e de documentos com foto, o escrivão escrevia conforme entendia a pronúncia do declarante, frequentemente simplificando consoantes duplas ou trocando Z/S, I/Y e PH/F.',
          },
          {
            question: 'Como usar essas variantes no FamilySearch?',
            answer:
              'Teste primeiro com a caixa "Correspondência exata" desmarcada e, se o registro não aparecer, pesquise manualmente cada variante principal combinada com o nome próprio e o ano aproximado.',
          },
        ],
      },
      en: {
        name: 'Genealogy Surname Spelling Variants Generator',
        slug: 'surname-variants-generator',
        seo: {
          metaTitle: 'Surname Variants Generator (Genealogy) | PratiGuide',
          metaDescription:
            'Generate likely historical and phonetic surname spellings to unlock dead ends in FamilySearch, ship passenger lists and civil records.',
        },
        answer: {
          directAnswer:
            'Historical clerks recorded surnames phonetically, frequently dropping double letters or swapping S/Z, I/Y, PH/F and umlauts. Enter a family surname below to generate likely search variants instantly.',
        },
        faq: [
          {
            question: 'Why did my ancestor surname spelling change across records?',
            answer:
              'Spelling was rarely standardized before the 20th century, and immigration or parish clerks wrote names by ear based on local language rules.',
          },
        ],
      },
      es: {
        name: 'Generador de Variantes de Apellido para Genealogía',
        slug: 'generador-variantes-apellido',
        seo: {
          metaTitle: 'Generador de Variantes de Apellido | PratiGuide',
          metaDescription:
            'Genere grafías antiguas y fonéticas probables de apellidos para destrabar búsquedas en FamilySearch, listas de barcos y registros civiles.',
        },
        answer: {
          directAnswer:
            'Los escribanos antiguos anotaban apellidos de oído, simplificando consonantes dobles o alternando S/Z, I/Y y PH/F. Escriba un apellido para obtener las variantes históricas más probables.',
        },
        faq: [
          {
            question: '¿Cómo buscar estas variantes en FamilySearch?',
            answer:
              'Pruebe cada variante combinada con el nombre de pila, el lugar aproximado y una ventana de ±3 años.',
          },
        ],
      },
    },
  },
  {
    component: 'bee-calendar',
    type: 'checklist',
    categorySlug: 'meliponicultura-abelhas-sem-ferrao',
    locales: {
      pt: {
        name: 'Gerador de Calendário do Meliponário (Manejo Anual)',
        slug: 'calendario-do-meliponario',
        seo: {
          metaTitle: 'Calendário do Meliponário por Espécie | PratiGuide',
          metaDescription:
            'Escolha sua espécie de abelha sem ferrão e região para gerar a agenda anual imprimível de divisões, revisão, proteção térmica e colheita.',
        },
        answer: {
          directAnswer:
            'O manejo de abelhas sem ferrão segue o ciclo de florada e temperatura de cada região: primavera e verão concentram divisões e colheita responsável; outono serve para vedar caixas e revisar reservas; inverno ou estiagem pedem mínima abertura e proteção térmica.',
        },
        faq: [
          {
            question: 'Qual a melhor época para dividir uma colônia de abelha sem ferrão?',
            answer:
              'No Sul, Sudeste e Centro-Oeste, a janela mais segura vai da primavera ao início do verão (setembro a fevereiro), quando há florada forte e noites quentes. No Norte e Nordeste, acompanhe o início do período chuvoso e de florada local.',
          },
          {
            question: 'Por que não devo abrir a caixa racional em dias frios?',
            answer:
              'Abrir o ninho abaixo de 20 °C provoca choque térmico nos discos de cria, atrasa o desenvolvimento da colônia e facilita o ataque de forídeos enquanto as abelhas estão lentas.',
          },
        ],
      },
      en: {
        name: 'Stingless Bee Meliponary Seasonal Calendar Generator',
        slug: 'stingless-bee-calendar',
        seo: {
          metaTitle: 'Stingless Bee Seasonal Calendar | PratiGuide',
          metaDescription:
            'Pick your native stingless bee species and region to generate a printable seasonal calendar for splits, thermal protection and harvest.',
        },
        answer: {
          directAnswer:
            'Stingless beekeeping follows local bloom and temperature cycles: spring and summer favor splits and responsible honey harvest, autumn focuses on sealing hives and checking reserves, and winter or dry spells call for minimal disturbance.',
        },
        faq: [
          {
            question: 'When is the safest time to split a stingless bee colony?',
            answer:
              'Split only strong colonies during warm peak-bloom months so both mother and daughter hives have abundant pollen, nectar and stable temperatures.',
          },
        ],
      },
      es: {
        name: 'Generador de Calendario del Meliponario (Manejo Anual)',
        slug: 'calendario-meliponario',
        seo: {
          metaTitle: 'Calendario del Meliponario por Especie | PratiGuide',
          metaDescription:
            'Elija su especie de abeja sin aguijón y región para generar la agenda estacional imprimible de divisiones, cuidado térmico y cosecha.',
        },
        answer: {
          directAnswer:
            'El manejo sigue la floración y temperatura regional: primavera y verano concentran divisiones y cosecha; otoño prepara reservas y sellado; invierno o sequía exigen mínima apertura y protección térmica.',
        },
        faq: [
          {
            question: '¿Cuándo conviene dividir una colmena?',
            answer:
              'Durante la primavera y el verano cálido con floración abundante, siempre a partir de colonias fuertes con cría madura.',
          },
        ],
      },
    },
  },
]

for (const item of TOOLS_TO_PUBLISH) {
  const categoryId = catIdBySlug.get(item.categorySlug) ?? undefined
  const existing = await payload.find({
    collection: 'tools',
    locale: 'pt',
    draft: true,
    overrideAccess: true,
    where: { component: { equals: item.component } },
    limit: 1,
    depth: 0,
  })

  let docId
  const ptData = item.locales.pt
  if (existing.docs[0]) {
    docId = existing.docs[0].id
    await payload.update({
      collection: 'tools',
      id: docId,
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: ptData.name,
        slug: ptData.slug,
        type: item.type,
        component: item.component,
        category: categoryId,
        seo: ptData.seo,
        answer: ptData.answer,
        faq: ptData.faq,
        _status: 'published',
      },
    })
  } else {
    const created = await payload.create({
      collection: 'tools',
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: ptData.name,
        slug: ptData.slug,
        type: item.type,
        component: item.component,
        category: categoryId,
        seo: ptData.seo,
        answer: ptData.answer,
        faq: ptData.faq,
        _status: 'published',
      },
    })
    docId = created.id
  }

  for (const loc of ['en', 'es']) {
    const locData = item.locales[loc]
    await payload.update({
      collection: 'tools',
      id: docId,
      locale: loc,
      overrideAccess: true,
      data: {
        name: locData.name,
        slug: locData.slug,
        seo: locData.seo,
        answer: locData.answer,
        faq: locData.faq,
        _status: 'published',
      },
    })
  }

  console.log('TOOL_PUBLISHED:', { id: docId, component: item.component, slugPt: ptData.slug })
}

process.exit(0)
