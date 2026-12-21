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
    component: 'ac-btu',
    type: 'calculator',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    locales: {
      pt: {
        name: 'Calculadora de BTUs de Ar-Condicionado por m²',
        slug: 'calculadora-btus-ar-condicionado',
        seo: {
          metaTitle: 'Calculadora de BTUs de Ar-Condicionado | PratiGuide',
          metaDescription:
            'Calcule quantos BTUs de ar-condicionado seu quarto ou sala precisa conforme área em m², incidência de sol, pessoas e eletrônicos.',
        },
        answer: {
          directAnswer:
            'Para dimensionar o ar-condicionado corretamente, multiplique a área do cômodo por 600 BTUs/m² (ou 800 BTUs/m² se bater sol forte da tarde), some 600 BTUs por pessoa adicional e 600 BTUs por aparelho eletrônico que gera calor, arredondando para a faixa comercial seguinte (9.000, 12.000, 18.000 ou 24.000 BTUs).',
        },
        faq: [
          {
            question: 'O que acontece se eu comprar um ar-condicionado com menos BTUs que o necessário?',
            answer:
              'O compressor trabalha em carga máxima por horas sem atingir a temperatura desejada, consumindo mais energia elétrica, gerando mais ruído e reduzindo a vida útil do equipamento.',
          },
          {
            question: 'Vale a pena escolher um modelo Inverter mesmo em quarto pequeno?',
            answer:
              'Sim. O ar-condicionado Inverter reduz a rotação do compressor após atingir a temperatura configurada, economizando energia e evitando o liga-desliga barulhento durante a noite.',
          },
        ],
      },
      en: {
        name: 'AC BTU Sizing Calculator (Room Size & Sun Load)',
        slug: 'ac-btu-calculator',
        seo: {
          metaTitle: 'AC BTU Calculator by Room Size | PratiGuide',
          metaDescription:
            'Calculate exact air conditioner BTU capacity from room area in m², sun exposure, occupants and heat-generating electronics.',
        },
        answer: {
          directAnswer:
            'Multiply room area by 600 BTU/m² (or 800 BTU/m² for strong afternoon sun), add 600 BTU per extra occupant and 600 BTU per TV or computer, then round up to the next standard Inverter unit size (9,000 to 24,000 BTU).',
        },
        faq: [
          {
            question: 'Why does afternoon sun increase BTU needs so much?',
            answer:
              'Direct afternoon sunlight heats windows and exterior walls rapidly, adding significant thermal load right when outdoor temperatures peak.',
          },
        ],
      },
      es: {
        name: 'Calculadora de BTU de Aire Acondicionado por m²',
        slug: 'calculadora-btu-aire-acondicionado',
        seo: {
          metaTitle: 'Calculadora de BTU de Aire Acondicionado | PratiGuide',
          metaDescription:
            'Calcule los BTU exactos que necesita su habitación o sala según m², sol de tarde, personas y equipos electrónicos.',
        },
        answer: {
          directAnswer:
            'Multiplique los metros cuadrados por 600 BTU/m² (800 BTU/m² si recibe sol fuerte de tarde), sume 600 BTU por persona adicional y por equipo electrónico y redondee al siguiente tamaño comercial Inverter.',
        },
        faq: [
          {
            question: '¿Conviene elegir un equipo Inverter?',
            answer:
              'Sí. El compresor Inverter regula su velocidad una vez alcanzada la temperatura, ahorrando electricidad y manteniendo el ambiente más silencioso.',
          },
        ],
      },
    },
  },
  {
    component: 'passphrase',
    type: 'calculator',
    categorySlug: 'seguranca-digital-pratica',
    locales: {
      pt: {
        name: 'Gerador de Frase-Senha (Passphrase) 100% Local',
        slug: 'gerador-frase-senha',
        seo: {
          metaTitle: 'Gerador de Frase-Senha 100% Local | PratiGuide',
          metaDescription:
            'Gere frases-senhas fortes e fáceis de memorizar direto no seu navegador via Web Crypto API, sem enviar nada para servidores.',
        },
        answer: {
          directAnswer:
            'Uma frase-senha (passphrase) combina 5 a 7 palavras aleatórias comuns separadas por hífen ou ponto. Ela é muito mais fácil de digitar e lembrar do que senhas curtas cheias de símbolos, mantendo altíssima entropia contra ataques de força bruta. Tudo abaixo é gerado localmente no seu navegador.',
        },
        faq: [
          {
            question: 'A senha gerada aqui é enviada ou salva em algum servidor?',
            answer:
              'Não. O sorteio das palavras usa a função criptográfica nativa do seu próprio navegador (window.crypto.getRandomValues) e nenhuma senha trafega pela internet.',
          },
          {
            question: 'Onde devo usar uma frase-senha em vez de senha aleatória de símbolos?',
            answer:
              'Use frases-senhas memorizáveis para a senha mestra do seu gerenciador de senhas (Bitwarden, 1Password, KeePassXC), criptografia de disco (BitLocker/LUKS) e login principal do computador.',
          },
        ],
      },
      en: {
        name: '100% Local Passphrase Generator (Web Crypto API)',
        slug: 'passphrase-generator',
        seo: {
          metaTitle: 'Local Passphrase Generator & Entropy | PratiGuide',
          metaDescription:
            'Generate strong, easy-to-remember passphrases locally in your browser using Web Crypto API with zero server requests.',
        },
        answer: {
          directAnswer:
            'A passphrase joins 5 to 7 randomly selected common words. It is far easier to type and remember than short complex passwords while delivering high cryptographic entropy. Everything runs 100% locally in your browser.',
        },
        faq: [
          {
            question: 'Is my generated passphrase ever sent over the internet?',
            answer:
              'Never. Words are chosen locally using your browser Web Crypto API (crypto.getRandomValues) and never leave your device.',
          },
        ],
      },
      es: {
        name: 'Generador de Frases-Contraseña 100% Local',
        slug: 'generador-frases-contrasena',
        seo: {
          metaTitle: 'Generador de Frases-Contraseña Local | PratiGuide',
          metaDescription:
            'Cree frases-contraseña fuertes y fáciles de recordar en su navegador con Web Crypto API, sin enviar datos a ningún servidor.',
        },
        answer: {
          directAnswer:
            'Una frase-contraseña combina 5 a 7 palabras aleatorias comunes. Resulta más fácil de escribir y recordar que claves cortas con símbolos, ofreciendo alta entropía. Todo se genera localmente en su navegador.',
        },
        faq: [
          {
            question: '¿Las contraseñas generadas se guardan en algún servidor?',
            answer:
              'No. Se generan localmente mediante la Web Crypto API de su propio navegador y nunca salen del dispositivo.',
          },
        ],
      },
    },
  },
  {
    component: 'ups-sizing',
    type: 'calculator',
    categorySlug: 'homelab-self-hosting-nas',
    locales: {
      pt: {
        name: 'Calculadora de Nobreak (UPS) e Autonomia para Homelab',
        slug: 'calculadora-nobreak-ups',
        seo: {
          metaTitle: 'Calculadora de Nobreak (UPS) e Bateria | PratiGuide',
          metaDescription:
            'Descubra quantos VA e qual capacidade de bateria 12V seu nobreak precisa para proteger NAS, mini PC e roteador com folga e desligamento seguro.',
        },
        answer: {
          directAnswer:
            'Para dimensionar um nobreak (UPS), some o consumo real em watts dos equipamentos, adicione 25% de folga e divida pelo fator de potência do nobreak (geralmente 0,6 em modelos residenciais ou 0,7 em senoidais) para obter o mínimo em VA. Para homelabs, 15 a 20 minutos bastam para o desligamento automático seguro via USB (NUT).',
        },
        faq: [
          {
            question: 'Qual a diferença entre VA e Watts no nobreak?',
            answer:
              'VA é a potência aparente e Watts é a potência real útil. Um nobreak de 1.000 VA com fator de potência 0,6 entrega na prática no máximo 600 W de carga.',
          },
          {
            question: 'Preciso de nobreak senoidal puro para NAS e mini PC?',
            answer:
              'Se o servidor ou PC usa fonte com PFC ativo (quase todas as fontes modernas de qualidade), um nobreak senoidal puro evita desligamentos bruscos na hora da troca para bateria.',
          },
        ],
      },
      en: {
        name: 'UPS Sizing & Battery Runtime Calculator for Homelab',
        slug: 'ups-sizing-runtime-calculator',
        seo: {
          metaTitle: 'UPS Sizing & Battery Runtime Calculator | PratiGuide',
          metaDescription:
            'Calculate minimum UPS VA rating and 12V battery capacity to protect your NAS, mini PC and router with safe automatic shutdown.',
        },
        answer: {
          directAnswer:
            'Sum your equipment wattage, add 25% headroom and divide by your UPS power factor (typically 0.6 to 0.8) to get minimum VA. For a homelab or NAS, 15 to 20 minutes of runtime is ideal for clean automatic shutdown via NUT.',
        },
        faq: [
          {
            question: 'Why does VA differ from Watts on a UPS?',
            answer:
              'VA is apparent power while Watts is real usable power. A 1000 VA UPS with a 0.6 power factor supports up to 600 W of real load.',
          },
        ],
      },
      es: {
        name: 'Calculadora de UPS / Nobreak y Autonomía para Homelab',
        slug: 'calculadora-ups-nobreak',
        seo: {
          metaTitle: 'Calculadora de UPS / Nobreak y Batería | PratiGuide',
          metaDescription:
            'Calcule los VA mínimos y la capacidad de batería 12V para proteger su NAS, mini PC y router ante cortes de energía.',
        },
        answer: {
          directAnswer:
            'Sume los vatios reales de sus equipos, agregue 25% de margen y divida por el factor de potencia del UPS (0,6 a 0,8) para obtener los VA mínimos. En homelab, 15 a 20 minutos bastan para un apagado automático seguro.',
        },
        faq: [
          {
            question: '¿Cuál es la diferencia entre VA y Watts en un UPS?',
            answer:
              'VA es potencia aparente y Watts es potencia real. Un UPS de 1000 VA con factor 0,6 entrega como máximo 600 W reales.',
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
