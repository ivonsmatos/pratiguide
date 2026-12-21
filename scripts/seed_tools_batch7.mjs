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
    component: 'hourly-rate',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Valor da Hora de Trabalho (CLT × PJ / Freelance)',
        slug: 'calculadora-valor-hora-trabalho',
        seo: {
          metaTitle: 'Calculadora de Valor da Hora (CLT × PJ) | PratiGuide',
          metaDescription:
            'Calcule quanto vale sua hora real no CLT (com 13º, férias, FGTS, benefícios e deslocamento) e quanto cobrar por hora como PJ ou freelancer.',
        },
        answer: {
          directAnswer:
            'Para descobrir o valor real da sua hora de trabalho, não basta dividir o salário por 220: some 13º salário, 1/3 de férias, FGTS e benefícios anuais e divida pelas horas trabalhadas no ano. Para empatar como PJ ou freelancer, inclua impostos, custos fixos e o percentual de horas não faturáveis (orçamentos e administração).',
        },
        faq: [
          {
            question: 'Quanto um contrato PJ precisa pagar para empatar com um salário CLT?',
            answer:
              'Em geral, entre 35% e 60% a mais sobre o salário bruto CLT, dependendo dos benefícios (plano de saúde, VR/VA), da alíquota do Simples Nacional e das despesas fixas como contabilidade.',
          },
          {
            question: 'Por que incluir horas não faturáveis no cálculo de freelancer?',
            answer:
              'Quem trabalha por conta própria gasta em média 15% a 30% da semana em reuniões comerciais, propostas, cobrança e gestão. Se você não embutir esse tempo na tarifa horária, acaba ganhando bem menos do que planejou.',
          },
        ],
      },
      en: {
        name: 'Hourly Rate Calculator (Employee vs Contractor / Freelance)',
        slug: 'hourly-rate-calculator',
        seo: {
          metaTitle: 'Hourly Rate Calculator (Employee vs Freelance) | PratiGuide',
          metaDescription:
            'Calculate your true employee hourly rate including benefits and commute, and find the minimum freelance or contractor rate to break even.',
        },
        answer: {
          directAnswer:
            'Your true hourly rate accounts for annual bonuses, benefits, paid vacation and commute hours. When pricing freelance or contractor work, factor in taxes, fixed overhead and non-billable administrative hours to avoid undercharging.',
        },
        faq: [
          {
            question: 'Why must a freelance hourly rate be higher than an employee hourly wage?',
            answer:
              'Freelancers cover their own taxes, health insurance, paid time off, software/accounting overhead and unbilled hours spent on sales and administration.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Valor de la Hora (Empleado vs Freelance)',
        slug: 'calculadora-valor-hora-trabajo',
        seo: {
          metaTitle: 'Calculadora de Valor Hora (Freelance) | PratiGuide',
          metaDescription:
            'Calcule cuánto vale su hora real como empleado y cuál es la tarifa mínima por hora o diaria para cobrar como independiente o freelancer.',
        },
        answer: {
          directAnswer:
            'Para calcular el valor real de su hora, incluya aguinaldo, vacaciones, beneficios y tiempo de traslado. Como freelancer o contratista, sume impuestos, costos fijos y porcentaje de horas no facturables.',
        },
        faq: [
          {
            question: '¿Por qué sumar horas no facturables en la tarifa freelance?',
            answer:
              'Porque presupuestos, gestión y búsqueda de clientes consumen entre 15% y 30% de la semana y deben sostenerse con las horas facturadas.',
          },
        ],
      },
    },
  },
  {
    component: 'compound-interest',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Juros Compostos com Aportes Mensais',
        slug: 'calculadora-juros-compostos',
        seo: {
          metaTitle: 'Calculadora de Juros Compostos Online | PratiGuide',
          metaDescription:
            'Simule juros compostos com valor inicial, aportes mensais e taxa anual efetiva, vendo o total investido, juros ganhos e tabela ano a ano.',
        },
        answer: {
          directAnswer:
            'Nos juros compostos, o rendimento de cada mês passa a render novos juros nos meses seguintes. Informe valor inicial, aporte mensal, taxa anual efetiva e prazo para visualizar o efeito bola de neve ano a ano.',
        },
        faq: [
          {
            question: 'Como a taxa anual é convertida em taxa mensal nesta calculadora?',
            answer:
              'Usamos a taxa mensal equivalente composta: (1 + taxa anual)^(1/12) - 1, que é o padrão matemático real de investimentos como Tesouro Direto e CDBs, em vez de apenas dividir por 12.',
          },
          {
            question: 'O que pesa mais no longo prazo: aporte mensal ou taxa de juros?',
            answer:
              'Nos primeiros 5 anos, a disciplina dos aportes mensais faz quase toda a diferença. A partir de 10 a 15 anos, os juros acumulados costumam ultrapassar o total que saiu do seu bolso.',
          },
        ],
      },
      en: {
        name: 'Compound Interest Calculator (Monthly Contributions)',
        slug: 'compound-interest-calculator',
        seo: {
          metaTitle: 'Compound Interest Calculator | PratiGuide',
          metaDescription:
            'Simulate compound interest growth with initial savings, monthly contributions, effective annual rate and a year-by-year breakdown.',
        },
        answer: {
          directAnswer:
            'Compound interest earns returns on both your principal and accumulated interest. Enter your starting balance, monthly deposit, annual return and horizon to see your year-by-year growth.',
        },
        faq: [
          {
            question: 'How is the annual rate converted to monthly compounding?',
            answer:
              'We use the effective monthly rate formula (1 + annual_rate)^(1/12) - 1 for accurate annual-to-monthly compounding.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Interés Compuesto con Aportes Mensuales',
        slug: 'calculadora-interes-compuesto',
        seo: {
          metaTitle: 'Calculadora de Interés Compuesto | PratiGuide',
          metaDescription:
            'Simule el crecimiento por interés compuesto con capital inicial, aportes mensuales, tasa anual efectiva y tabla año por año.',
        },
        answer: {
          directAnswer:
            'El interés compuesto genera rendimientos sobre el capital y los intereses previos. Ingrese monto inicial, aporte mensual, tasa anual y plazo para ver su proyección año a año.',
        },
        faq: [
          {
            question: '¿Cómo se convierte la tasa anual a tasa mensual?',
            answer:
              'Aplicamos la tasa mensual equivalente efectiva: (1 + tasa anual)^(1/12) - 1.',
          },
        ],
      },
    },
  },
  {
    component: 'fuel-trip',
    type: 'calculator',
    locales: {
      pt: {
        name: 'Calculadora de Combustível (Álcool × Gasolina e Custo de Viagem)',
        slug: 'calculadora-combustivel-viagem',
        seo: {
          metaTitle: 'Calculadora Álcool × Gasolina e Viagem | PratiGuide',
          metaDescription:
            'Descubra se compensa álcool ou gasolina pelo consumo real do seu carro e calcule o custo total da viagem com pedágios e divisão por pessoa.',
        },
        answer: {
          directAnswer:
            'A regra clássica dos 70% é apenas uma média: o jeito exato de escolher entre etanol e gasolina é dividir o preço do litro pelo consumo real (km/L) do seu carro em cada combustível. O menor custo por quilômetro vence.',
        },
        faq: [
          {
            question: 'A regra dos 70% entre álcool e gasolina sempre funciona?',
            answer:
              'Nem sempre. Motores flex modernos frequentemente rendem 72% a 75% no etanol em relação à gasolina, fazendo o álcool compensar mesmo quando custa até 73% do preço da gasolina.',
          },
          {
            question: 'Como calcular o rateio justo de uma viagem de carro?',
            answer:
              'Informe a distância total (ida e volta), o valor somado de todos os pedágios e o número de passageiros para ver o custo exato por pessoa.',
          },
        ],
      },
      en: {
        name: 'Fuel Comparison & Road Trip Cost Calculator',
        slug: 'fuel-trip-cost-calculator',
        seo: {
          metaTitle: 'Fuel & Road Trip Cost Calculator | PratiGuide',
          metaDescription:
            'Compare ethanol vs gasoline cost per km using your vehicle real fuel economy and split total trip fuel and tolls across passengers.',
        },
        answer: {
          directAnswer:
            'Divide each fuel price per liter by your vehicle real km/L efficiency to find the lowest cost per kilometer, then add tolls and divide by passengers for an instant road trip split.',
        },
        faq: [
          {
            question: 'Why compare cost per km instead of a fixed percentage rule?',
            answer:
              'Modern flex-fuel engines vary widely in ethanol efficiency; using your car real km/L gives the exact break-even point.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Combustible (Etanol × Gasolina y Costo de Viaje)',
        slug: 'calculadora-combustible-viaje',
        seo: {
          metaTitle: 'Calculadora de Combustible y Viaje | PratiGuide',
          metaDescription:
            'Compare etanol vs gasolina según el consumo real km/L de su vehículo y divida el costo total del viaje con peajes entre pasajeros.',
        },
        answer: {
          directAnswer:
            'Divida el precio por litro entre el rendimiento real (km/L) de su vehículo en cada combustible para hallar el menor costo por kilómetro y calcular el total del viaje con peajes.',
        },
        faq: [
          {
            question: '¿Cómo dividir los gastos de un viaje en auto?',
            answer:
              'Ingrese la distancia total (ida y vuelta), el total de peajes y la cantidad de pasajeros para ver el costo exacto por persona.',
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
