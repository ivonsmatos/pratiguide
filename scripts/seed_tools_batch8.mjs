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

const TOOLS_TO_PUBLISH = [
  {
    component: 'loan-sac-price',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Financiamento (SAC × Price + Amortização Extra)',
        slug: 'calculadora-financiamento-sac-price',
        seo: {
          metaTitle: 'Calculadora de Financiamento SAC × Price | PratiGuide',
          metaDescription:
            'Compare Tabela SAC e Price lado a lado e simule quantos meses e juros você economiza fazendo amortização extra mensal no imóvel ou carro.',
        },
        answer: {
          directAnswer:
            'Na Tabela SAC, a amortização é fixa e as parcelas caem todo mês, gerando menos juros totais do que na Tabela Price (parcela fixa). Além disso, amortizar um valor extra mensal direto no saldo devedor encurta drasticamente o prazo e corta dezenas de milhares de reais em juros.',
        },
        faq: [
          {
            question: 'Qual é melhor: Tabela SAC ou Tabela Price?',
            answer:
              'A Tabela SAC começa com parcela um pouco mais alta, mas amortiza o saldo devedor mais rápido e custa menos juros no total. A Price facilita caber no orçamento inicial, porém cobra mais juros acumulados em prazos longos.',
          },
          {
            question: 'Ao amortizar extra, vale mais reduzir o prazo ou a parcela?',
            answer:
              'Reduzir o prazo (mantendo a parcela atual) gera a maior economia de juros no longo prazo, porque você elimina meses inteiros de incidência de juros sobre o saldo devedor.',
          },
        ],
      },
      en: {
        name: 'Mortgage & Loan Amortization Calculator (Fixed vs SAC)',
        slug: 'mortgage-loan-amortization-calculator',
        seo: {
          metaTitle: 'Loan & Mortgage Amortization Calculator | PratiGuide',
          metaDescription:
            'Compare fixed-payment vs constant-amortization loans and calculate exact months and interest saved with extra monthly principal payments.',
        },
        answer: {
          directAnswer:
            'Constant amortization (SAC) pays down principal faster and saves total interest compared to fixed installments (Price). Adding even a modest extra monthly principal payment shaves years off long-term mortgages.',
        },
        faq: [
          {
            question: 'How does extra monthly amortization save so much interest?',
            answer:
              'Every extra dollar applied directly to principal stops compounding interest for all remaining months of the loan.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Préstamo e Hipoteca (SAC × Price + Amortización)',
        slug: 'calculadora-prestamo-amortizacion',
        seo: {
          metaTitle: 'Calculadora de Préstamo e Hipoteca | PratiGuide',
          metaDescription:
            'Compare sistema francés (cuota fija) vs alemán (cuota decreciente) y simule meses e intereses ahorrados con abonos extra mensuales.',
        },
        answer: {
          directAnswer:
            'El sistema de amortización constante (SAC/alemán) reduce la deuda más rápido y paga menos intereses totales que el sistema francés de cuota fija. Sumar un abono extra mensual acorta años de préstamo.',
        },
        faq: [
          {
            question: '¿Conviene reducir plazo o cuota al adelantar capital?',
            answer:
              'Reducir el plazo genera el mayor ahorro total de intereses al eliminar meses completos de financiamiento.',
          },
        ],
      },
    },
  },
  {
    component: 'percentage-rule3',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Porcentagem, Desconto e Regra de Três (3 em 1)',
        slug: 'calculadora-porcentagem-regra-de-tres',
        seo: {
          metaTitle: 'Calculadora de Porcentagem e Regra de 3 | PratiGuide',
          metaDescription:
            'Calcule quanto é X% de Y, qual percentual um valor representa, preço final com desconto ou aumento e regra de três simples na hora.',
        },
        answer: {
          directAnswer:
            'Resolva em segundos os quatro cálculos mais usados no dia a dia: percentual de um valor (X% de Y), proporção entre dois números, preço final com desconto ou aumento percentual e regra de três simples (X = B × C ÷ A).',
        },
        faq: [
          {
            question: 'Como calcular desconto percentual de cabeça?',
            answer:
              'Multiplique o preço original por (1 - desconto/100). Por exemplo, 20% de desconto em R$ 320 equivale a 320 × 0,80 = R$ 256.',
          },
          {
            question: 'Como funciona a regra de três simples direta?',
            answer:
              'Se A está para B assim como C está para X, basta multiplicar cruzado: X = (B × C) ÷ A.',
          },
        ],
      },
      en: {
        name: 'Percentage, Discount & Rule of Three Calculator',
        slug: 'percentage-discount-calculator',
        seo: {
          metaTitle: 'Percentage, Discount & Rule of Three | PratiGuide',
          metaDescription:
            'Calculate X% of Y, percentage share, final price after discount or markup, and simple rule of three instantly in one clean screen.',
        },
        answer: {
          directAnswer:
            'Solve the four most common everyday math questions on one screen: X% of Y, what percent X is of Y, final price with discount or markup, and simple rule of three.',
        },
        faq: [
          {
            question: 'How do you calculate a percentage discount?',
            answer:
              'Multiply the original price by (1 - discount/100). A 20% discount on $100 is $100 × 0.80 = $80.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Porcentaje, Descuento y Regla de Tres',
        slug: 'calculadora-porcentaje-regla-de-tres',
        seo: {
          metaTitle: 'Calculadora de Porcentaje y Regla de Tres | PratiGuide',
          metaDescription:
            'Calcule X% de Y, qué porcentaje representa un número, precio final con descuento o aumento y regla de tres simple al instante.',
        },
        answer: {
          directAnswer:
            'Resuelva en una sola pantalla los cuatro cálculos más frecuentes: porcentaje de un valor, proporción porcentual, descuentos o aumentos y regla de tres simple.',
        },
        faq: [
          {
            question: '¿Cómo calcular la regla de tres simple?',
            answer:
              'Si A corresponde a B y C corresponde a X, multiplique en cruz: X = (B × C) ÷ A.',
          },
        ],
      },
    },
  },
  {
    component: 'bbq-party',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Churrasco e Festa (Carnes, Bebidas e Carvão)',
        slug: 'calculadora-de-churrasco',
        seo: {
          metaTitle: 'Calculadora de Churrasco: carnes e bebidas | PratiGuide',
          metaDescription:
            'Calcule quantos quilos de carne, linguiça, sacos de carvão, gelo, pão de alho e cerveja comprar para seu churrasco e copie a lista no WhatsApp.',
        },
        answer: {
          directAnswer:
            'Para um churrasco de até 4 horas, calcule cerca de 450 g de carnes por adulto e 200 g por criança (subindo 25% em festas de 6 horas ou mais), 1 kg de carvão para cada 1 kg de carne e 1,5 L de cerveja por adulto que bebe. Copie a lista pronta abaixo.',
        },
        faq: [
          {
            question: 'Quanto de carne calcular por pessoa no churrasco?',
            answer:
              'A média equilibrada para 4 horas é de 450 g por adulto (cerca de 55% bovina, 25% linguiça e 20% frango ou suína) e 200 g por criança, quando há acompanhamentos como pão de alho, arroz e vinagrete.',
          },
          {
            question: 'Quantos sacos de carvão comprar?',
            answer:
              'Use a regra prática de 1 kg de carvão para cada 1 kg de carne assada. Para 6 kg de carne, compre 2 sacos de 3 kg de carvão de boa qualidade.',
          },
        ],
      },
      en: {
        name: 'BBQ & Party Calculator (Meat, Charcoal, Ice & Drinks)',
        slug: 'bbq-party-calculator',
        seo: {
          metaTitle: 'BBQ & Party Shopping List Calculator | PratiGuide',
          metaDescription:
            'Calculate exact kg of beef, sausage, chicken, charcoal bags, ice and drinks per guest and copy your ready-to-share BBQ shopping list.',
        },
        answer: {
          directAnswer:
            'Plan around 450 g of mixed meats per adult and 200 g per child for a 4-hour BBQ (+25% for 6+ hours), 1 kg of charcoal per kg of meat and 1.5 L of beer per beer drinker.',
        },
        faq: [
          {
            question: 'How much meat should I buy per adult for a BBQ?',
            answer:
              'About 450 g (1 lb) per adult split across beef, sausages and chicken/pork is ideal when serving sides.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Asado y Fiesta (Carne, Carbón y Bebidas)',
        slug: 'calculadora-de-asado',
        seo: {
          metaTitle: 'Calculadora de Asado: carne, carbón y bebidas | PratiGuide',
          metaDescription:
            'Calcule kilos exactos de carne, chorizo, carbón, hielo y bebidas según sus invitados y copie la lista de compras lista para WhatsApp.',
        },
        answer: {
          directAnswer:
            'Para un asado de 4 horas, calcule 450 g de carnes por adulto y 200 g por niño (+25% en reuniones de 6+ horas), 1 kg de carbón por cada kilo de carne y 1,5 L de cerveza por adulto que toma.',
        },
        faq: [
          {
            question: '¿Cuánto carbón se necesita por kilo de carne?',
            answer:
              'La regla práctica es 1 kg de carbón por cada 1 kg de carne a asar, redondeando en bolsas de 3 kg.',
          },
        ],
      },
    },
  },
]

for (const item of TOOLS_TO_PUBLISH) {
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
