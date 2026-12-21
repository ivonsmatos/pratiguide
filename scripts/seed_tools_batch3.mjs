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
    component: 'homelab-power',
    type: 'calculator',
    categorySlug: 'homelab-self-hosting-nas',
    locales: {
      pt: {
        name: 'Calculadora de Custo de Energia do Homelab (24/7)',
        slug: 'calculadora-energia-homelab',
        seo: {
          metaTitle: 'Calculadora de custo de energia do homelab | PratiGuide',
          metaDescription:
            'Calcule quanto um mini PC, NAS ou servidor antigo ligado 24h custa por mês e por ano na conta de luz e compare opções mais econômicas.',
        },
        answer: {
          directAnswer:
            'Para descobrir o custo real do seu homelab na conta de luz, multiplique o consumo médio em watts pelas horas diárias, divida por 1.000 para obter kWh e multiplique pela tarifa efetiva (com impostos). Um mini PC de 10 W ligado 24/7 consome cerca de 7,3 kWh/mês, enquanto um PC antigo de 85 W chega a 62 kWh/mês.',
        },
        faq: [
          {
            question: 'Como descobrir a tarifa real do kWh na minha conta de luz?',
            answer:
              'Divida o valor total a pagar da sua fatura de energia pela quantidade total de kWh consumidos no mês. Isso já inclui ICMS, PIS/COFINS e bandeira tarifária, dando um cálculo muito mais fiel do que a tarifa base.',
          },
          {
            question: 'Vale a pena trocar um PC desktop antigo por um mini PC N100?',
            answer:
              'Na maioria dos casos, sim. Um PC antigo consumindo 80 a 100 W em idle custa entre 600 e 900 reais por ano em energia no Brasil; um mini PC de 10 W consome menos de 100 reais/ano e costuma se pagar em 12 a 18 meses só na economia de luz.',
          },
          {
            question: 'O nobreak (UPS) aumenta o consumo na tomada?',
            answer:
              'Sim. Nobreaks domésticos adicionam entre 5% e 15% de perda elétrica contínua para manter a bateria carregada e o circuito ativo. Se você mediu o consumo direto no PC (e não antes do nobreak), marque +10% de perda na calculadora.',
          },
        ],
      },
      en: {
        name: 'Homelab Power Cost Calculator (24/7 Electricity)',
        slug: 'homelab-power-cost-calculator',
        seo: {
          metaTitle: 'Homelab Power Cost Calculator (24/7 kWh & Bill) | PratiGuide',
          metaDescription:
            'Calculate monthly and yearly electricity cost for a 24/7 Mini PC, NAS or old desktop server and compare annual savings.',
        },
        answer: {
          directAnswer:
            'Multiply average watts by daily uptime hours, divide by 1,000 for daily kWh and multiply by your real electricity rate. A 10 W Intel N100 Mini PC uses ~7.3 kWh/month running 24/7, while an 85 W old desktop burns ~62 kWh/month.',
        },
        faq: [
          {
            question: 'How do I find my true electricity rate per kWh?',
            answer:
              'Divide your total monthly electric bill (including delivery fees and taxes) by total kWh billed. That effective rate gives an accurate 24/7 homelab cost.',
          },
          {
            question: 'Should I measure wattage at the wall or use TDP?',
            answer:
              'Always prefer a wall power meter (smart plug) over CPU TDP. Idle draw is usually much lower than TDP, while disks, fans and UPS overhead add constant watts.',
          },
        ],
      },
      es: {
        name: 'Calculadora de Costo Eléctrico del Homelab (24/7)',
        slug: 'calculadora-energia-homelab',
        seo: {
          metaTitle: 'Calculadora de consumo y costo de energía del homelab | PratiGuide',
          metaDescription:
            'Calcule cuánto cuesta en la factura de luz mantener un Mini PC, NAS o servidor 24/7 y compare el ahorro anual.',
        },
        answer: {
          directAnswer:
            'Multiplique los vatios medios por las horas diarias, divida por 1.000 para obtener kWh y multiplique por su tarifa real con impuestos. Un Mini PC de 10 W encendido 24/7 consume ~7,3 kWh/mes frente a ~62 kWh/mes de un PC antiguo de 85 W.',
        },
        faq: [
          {
            question: '¿Cómo saber mi tarifa real por kWh?',
            answer:
              'Divida el importe total de su factura eléctrica (con impuestos y peajes) por los kWh totales consumidos en el período.',
          },
          {
            question: '¿Conviene cambiar un PC antiguo por un Mini PC para homelab?',
            answer:
              'Si el equipo funciona 24/7, pasar de 85 W a 10 W ahorra más de 650 kWh al año, amortizando el Mini PC en 1 a 2 años según la tarifa local.',
          },
        ],
      },
    },
  },
  {
    component: 'breach-24h',
    type: 'checklist',
    categorySlug: 'seguranca-digital-pratica',
    locales: {
      pt: {
        name: 'Plano das Primeiras 24h após Vazamento de Dados',
        slug: 'plano-24h-apos-vazamento',
        seo: {
          metaTitle: 'Plano 24h após vazamento de dados: o que fazer | PratiGuide',
          metaDescription:
            'Marque o que vazou (senha, e-mail, cartão, CPF, chip ou WhatsApp) e gere um roteiro imediato por ordem de prioridade para conter danos.',
        },
        answer: {
          directAnswer:
            'Após descobrir um vazamento ou invasão, aja em janelas de prioridade: nos primeiros 15 minutos bloqueie cartões/chip e proteja o e-mail principal; nas primeiras 2 horas troque senhas repetidas e ative 2FA por aplicativo; nas primeiras 24 horas consulte o Registrato e guarde protocolos.',
        },
        faq: [
          {
            question: 'Por que trocar a senha do e-mail principal vem antes das outras contas?',
            answer:
              'Porque quase todos os bancos, lojas e redes sociais enviam links de redefinição de senha para o seu e-mail. Se o invasor ainda tiver acesso à caixa de entrada, ele pode retomar qualquer conta que você acabou de trocar.',
          },
          {
            question: 'Meus dados ficam salvos quando marco as opções nesta ferramenta?',
            answer:
              'Não. Todo o roteiro é montado localmente no seu navegador sem enviar nenhuma informação para servidores externos.',
          },
          {
            question: 'O que devo consultar se meu CPF ou documento vazou?',
            answer:
              'Acesse o Registrato do Banco Central para conferir contas bancárias, chaves Pix e empréstimos no seu nome, ative alertas de consulta de crédito e registre um Boletim de Ocorrência preventivo.',
          },
        ],
      },
      en: {
        name: 'First 24h After a Data Breach: Emergency Action Plan',
        slug: 'data-breach-24h-action-plan',
        seo: {
          metaTitle: 'First 24h Data Breach Action Plan Generator | PratiGuide',
          metaDescription:
            'Check what was exposed (password, email, card, ID, SIM or social) and generate an ordered, printable 24-hour containment checklist.',
        },
        answer: {
          directAnswer:
            'Contain a breach in time windows: in the first 15 minutes freeze cards/SIM and lock down your primary email; within 2 hours rotate reused passwords and switch from SMS to app-based 2FA; within 24 hours freeze credit reports and archive case numbers.',
        },
        faq: [
          {
            question: 'Why secure my primary email before other accounts?',
            answer:
              'Most banking, cloud and social accounts send password reset links to your primary email. Securing it first and checking hidden forwarding rules stops attackers from regaining access.',
          },
          {
            question: 'Is any data sent to a server when I use this checklist?',
            answer:
              'No. The checklist runs 100% locally in your browser with zero tracking or storage of what you select.',
          },
        ],
      },
      es: {
        name: 'Plan de las Primeras 24h tras una Filtración de Datos',
        slug: 'plan-24h-tras-filtracion',
        seo: {
          metaTitle: 'Plan de 24h tras filtración de datos: qué hacer | PratiGuide',
          metaDescription:
            'Marque qué datos o cuentas se vieron afectados y genere un plan de contención ordenado por urgencia, listo para copiar o imprimir.',
        },
        answer: {
          directAnswer:
            'Actúe por ventanas de prioridad: en los primeros 15 minutos bloquee tarjetas/SIM y asegure su correo principal; en 2 horas cambie claves repetidas y active 2FA por aplicación; en 24 horas revise reportes crediticios y guarde comprobantes.',
        },
        faq: [
          {
            question: '¿Por qué asegurar el correo principal primero?',
            answer:
              'Porque la mayoría de los servicios envían enlaces de recuperación al correo principal. Asegurarlo y cerrar sesiones evita que el atacante recupere el control.',
          },
          {
            question: '¿Esta herramienta guarda lo que selecciono?',
            answer:
              'No. Todo se calcula localmente en su navegador sin enviar ningún dato a servidores.',
          },
        ],
      },
    },
  },
  {
    component: 'flooring',
    type: 'calculator',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    locales: {
      pt: {
        name: 'Calculadora de Piso e Revestimento (Caixas, Argamassa e Rejunte)',
        slug: 'calculadora-de-piso',
        seo: {
          metaTitle: 'Calculadora de piso e revestimento: caixas e argamassa | PratiGuide',
          metaDescription:
            'Calcule quantas caixas de piso ou porcelanato comprar com margem de corte (reto, diagonal ou espinha de peixe), sacos de argamassa e rejunte.',
        },
        answer: {
          directAnswer:
            'Para comprar piso sem faltar peça do mesmo lote, some à área do ambiente a perda de corte (10% para paginação reta, 15% na diagonal e 20% em espinha de peixe) e divida pelo rendimento em m² impresso na caixa, sempre arredondando para cima.',
        },
        faq: [
          {
            question: 'Qual margem de perda devo usar ao comprar piso ou porcelanato?',
            answer:
              'Use 10% para paginação reta em cômodos regulares, 15% para paginação na diagonal ou ambientes com muitos recortes e 20% para espinha de peixe (chevron).',
          },
          {
            question: 'Quando é obrigatório fazer dupla colagem de argamassa?',
            answer:
              'Para peças grandes (maiores que 60 × 60 cm ou área acima de 900 cm²), a norma técnica recomenda dupla colagem (argamassa no contrapiso e no verso da peça), elevando o consumo de cerca de 5 kg/m² para 8 kg/m².',
          },
          {
            question: 'Por que devo guardar peças extras do mesmo lote?',
            answer:
              'Mesmo sendo o mesmo modelo, lotes diferentes de fabricação têm pequenas variações de tonalidade e calibre (tamanho em milímetros). Guardar algumas peças sobressalentes garante reparos futuros sem remendo visível.',
          },
        ],
      },
      en: {
        name: 'Flooring & Tile Calculator (Boxes, Mortar & Grout)',
        slug: 'flooring-tile-calculator',
        seo: {
          metaTitle: 'Flooring & Tile Calculator: Boxes, Waste & Mortar | PratiGuide',
          metaDescription:
            'Calculate tile boxes needed with cutting waste (straight, diagonal or herringbone), adhesive mortar bags and grout estimate.',
        },
        answer: {
          directAnswer:
            'Add cutting waste to your net floor area (10% straight, 15% diagonal, 20% herringbone) and divide by the m² coverage per box printed on the carton, rounding up to full boxes from the same shade batch.',
        },
        faq: [
          {
            question: 'How much extra tile should I buy for cuts and breakage?',
            answer:
              'Plan 10% extra for straight layouts, 15% for diagonal installations or rooms with many corners, and 20% for herringbone patterns.',
          },
          {
            question: 'Why does large-format tile use more adhesive mortar?',
            answer:
              'Tiles larger than 60 cm require back-buttering (applying mortar to both floor and tile back) to prevent hollow spots, raising mortar usage from ~5 kg/m² to ~8 kg/m².',
          },
        ],
      },
      es: {
        name: 'Calculadora de Pisos y Revestimientos (Cajas y Pegamento)',
        slug: 'calculadora-de-pisos',
        seo: {
          metaTitle: 'Calculadora de pisos y cerámicas: cajas y pegamento | PratiGuide',
          metaDescription:
            'Calcule cuántas cajas de piso o porcelanato comprar con margen de corte (recto, diagonal o espiga), sacos de pegamento y fragua.',
        },
        answer: {
          directAnswer:
            'Sume al área del ambiente el margen por cortes (10% recto, 15% diagonal, 20% espiga) y divida por los m² que trae cada caja, redondeando hacia arriba y comprando todo del mismo lote y tono.',
        },
        faq: [
          {
            question: '¿Cuánto porcentaje extra debo sumar por cortes?',
            answer:
              'Sume 10% para colocación recta, 15% para colocación en diagonal y 20% para espiga o habitaciones muy irregulares.',
          },
          {
            question: '¿Por qué el porcelanato grande consume más pegamento?',
            answer:
              'Las piezas mayores a 60 cm exigen doble encolado (en el piso y en el reverso de la pieza), aumentando el consumo de ~5 kg/m² a ~8 kg/m².',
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
