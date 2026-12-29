import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type CategoryKey, ToolsHubClient } from '@/components/tools/ToolsHubClient'
import { formatSeoTitle, getSiteUrl, isLocale, type Locale, uiCopy } from '@/lib/site'

const VALID_CATEGORIES = new Set<CategoryKey>([
  'all',
  'homelab',
  'automation',
  'security',
  'repair',
  'bees',
  'genealogy',
  'finance',
])

export const revalidate = 300

type Args = {
  params: Promise<{ locale: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

const HUB_TOOLS: Array<{
  id: string
  badge: Record<Locale, string>
  name: Record<Locale, string>
  summary: Record<Locale, string>
  href: Record<Locale, string>
}> = [
  {
    id: 'nas-raid',
    badge: { pt: 'Homelab / NAS', en: 'Homelab / NAS', es: 'Homelab / NAS' },
    name: {
      pt: 'Calculadora NAS/RAID',
      en: 'NAS/RAID Capacity Calculator',
      es: 'Calculadora NAS/RAID',
    },
    summary: {
      pt: 'Compare capacidade útil em TB e TiB, espaço de proteção e tolerância a falhas em RAID 0, 1, 5, 6 e 10.',
      en: 'Compare usable storage in TB and TiB, parity overhead and fault tolerance for RAID 0, 1, 5, 6 and 10.',
      es: 'Compare capacidad útil en TB y TiB, espacio de paridad y tolerancia a fallas en RAID 0, 1, 5, 6 y 10.',
    },
    href: {
      pt: '/pt/calculadora-nas-raid',
      en: '/en/nas-raid-calculator',
      es: '/es/calculadora-nas-raid',
    },
  },
  {
    id: 'zigbee',
    badge: { pt: 'Automação Local', en: 'Local Smart Home', es: 'Automatización Local' },
    name: {
      pt: 'Comparador Zigbee, Thread e Matter',
      en: 'Zigbee, Thread & Matter Comparator',
      es: 'Comparador Zigbee, Thread y Matter',
    },
    summary: {
      pt: 'Filtre coordenadores, sensores, interruptores e tomadas locais por alimentação, malha mesh e suporte sem nuvem.',
      en: 'Filter local coordinators, sensors, switches and smart plugs by power source, mesh routing and cloud-free support.',
      es: 'Filtre coordinadores, sensores, interruptores y enchufes locales por energía, malla mesh y soporte sin nube.',
    },
    href: {
      pt: '/pt/ferramentas/comparador-zigbee',
      en: '/en/ferramentas/comparador-zigbee',
      es: '/es/ferramentas/comparador-zigbee',
    },
  },
  {
    id: 'security',
    badge: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    name: {
      pt: 'Gerador de Checklist de Segurança',
      en: 'Security Checklist Generator',
      es: 'Generador de Checklist de Seguridad',
    },
    summary: {
      pt: 'Monte e imprima em PDF o checklist de senhas, 2FA, VPN, atualizações e backup 3-2-1 conforme seu perfil.',
      en: 'Build and print a PDF checklist for passwords, 2FA, VPN, updates and tested 3-2-1 backups by setup profile.',
      es: 'Genere e imprima en PDF un checklist de contraseñas, 2FA, VPN, actualizaciones y respaldos 3-2-1 según su perfil.',
    },
    href: {
      pt: '/pt/ferramentas/checklist-seguranca-homelab',
      en: '/en/ferramentas/checklist-seguranca-homelab',
      es: '/es/ferramentas/checklist-seguranca-homelab',
    },
  },
  {
    id: 'paint',
    badge: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    name: {
      pt: 'Calculadora de Tinta (Litros e Latas)',
      en: 'Paint Calculator (Liters & Cans)',
      es: 'Calculadora de Pintura (Litros y Latas)',
    },
    summary: {
      pt: 'Calcule litros exatos, margem de sobra e a combinação ideal de latas de 18 L, 3,6 L e 0,9 L antes de ir à loja.',
      en: 'Calculate exact paint liters, safety margin and optimal 18 L / 3.6 L / 0.9 L can breakdown before shopping.',
      es: 'Calcule litros exactos, margen de pérdida y combinación ideal de latas de 18 L, 3,6 L y 0,9 L antes de comprar.',
    },
    href: {
      pt: '/pt/calculadora-de-tinta',
      en: '/en/paint-calculator',
      es: '/es/calculadora-de-pintura',
    },
  },
  {
    id: 'bee-hive',
    badge: { pt: 'Meliponicultura', en: 'Stingless Beekeeping', es: 'Meliponicultura' },
    name: {
      pt: 'Calculadora de Caixa Racional (INPA / Nordestina)',
      en: 'Stingless Bee Hive Box Calculator',
      es: 'Calculadora de Caja Racional (INPA / Nordestina)',
    },
    summary: {
      pt: 'Descubra o modelo recomendado, medidas internas exatas, volume e espessura de madeira para cada espécie nativa.',
      en: 'Get recommended hive model, exact internal measurements, volume and wood thickness for native stingless bees.',
      es: 'Obtenga modelo recomendado, medidas internas exactas, volumen y espesor de madera para cada especie nativa.',
    },
    href: {
      pt: '/pt/calculadora-caixa-abelha',
      en: '/en/stingless-bee-hive-calculator',
      es: '/es/calculadora-caja-abejas',
    },
  },
  {
    id: 'genealogy',
    badge: { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' },
    name: {
      pt: 'Gerador de Citação & Datas Genealógicas',
      en: 'Genealogy Citation & Birth Year Tool',
      es: 'Generador de Citas y Fechas Genealógicas',
    },
    summary: {
      pt: 'Monte citações padronizadas de cartórios, batismos e jornais e calcule a janela de nascimento pela idade no registro.',
      en: 'Build verifiable citations for church/civil records and estimate historical birth year ranges from declared age.',
      es: 'Cree citas verificables de registros parroquiales o civiles y calcule el rango de nacimiento según edad declarada.',
    },
    href: {
      pt: '/pt/gerador-citacao-genealogica',
      en: '/en/genealogy-citation-generator',
      es: '/es/generador-citas-genealogicas',
    },
  },
  {
    id: 'homelab-power',
    badge: { pt: 'Homelab / Energia', en: 'Homelab / Power', es: 'Homelab / Energía' },
    name: {
      pt: 'Calculadora de Custo de Energia do Homelab',
      en: 'Homelab Power Cost Calculator',
      es: 'Calculadora de Energía del Homelab',
    },
    summary: {
      pt: 'Descubra quanto seu servidor 24/7 custa por mês e por ano na conta de luz e compare Mini PC, NAS e PC antigo.',
      en: 'Calculate monthly and yearly electricity cost for 24/7 homelab hardware and compare Mini PC, NAS and old PCs.',
      es: 'Calcule el gasto eléctrico mensual y anual de su homelab 24/7 y compare Mini PC, NAS y PC antiguo.',
    },
    href: {
      pt: '/pt/calculadora-energia-homelab',
      en: '/en/homelab-power-cost-calculator',
      es: '/es/calculadora-energia-homelab',
    },
  },
  {
    id: 'breach-24h',
    badge: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    name: {
      pt: 'Plano 24h após Vazamento de Dados',
      en: 'First 24h Data Breach Action Plan',
      es: 'Plan de 24h tras Filtración de Datos',
    },
    summary: {
      pt: 'Marque o que vazou (senha, e-mail, cartão, CPF, chip ou WhatsApp) e receba um roteiro imediato por ordem de urgência.',
      en: 'Check what was compromised (password, email, card, ID, SIM or social) and get an ordered emergency response plan.',
      es: 'Marque qué se vio afectado y obtenga una hoja de ruta priorizada por ventanas de tiempo, lista para imprimir.',
    },
    href: {
      pt: '/pt/plano-24h-apos-vazamento',
      en: '/en/data-breach-24h-action-plan',
      es: '/es/plan-24h-tras-filtracion',
    },
  },
  {
    id: 'flooring',
    badge: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    name: {
      pt: 'Calculadora de Piso e Revestimento',
      en: 'Flooring & Tile Calculator',
      es: 'Calculadora de Pisos y Cerámicas',
    },
    summary: {
      pt: 'Estime caixas de piso/porcelanato com margem de corte (reto, diagonal ou espinha de peixe), argamassa e rejunte.',
      en: 'Estimate tile boxes with cutting waste (straight, diagonal or herringbone), adhesive mortar bags and grout.',
      es: 'Calcule cajas de piso con margen de corte (recto, diagonal o espiga), sacos de pegamento y fragua.',
    },
    href: {
      pt: '/pt/calculadora-de-piso',
      en: '/en/flooring-tile-calculator',
      es: '/es/calculadora-de-pisos',
    },
  },
  {
    id: 'backup-321',
    badge: { pt: 'Homelab / Backup', en: 'Homelab / Backup', es: 'Homelab / Backup' },
    name: {
      pt: 'Planejador de Backup 3-2-1',
      en: 'Backup 3-2-1 Planner',
      es: 'Planificador de Backup 3-2-1',
    },
    summary: {
      pt: 'Avalie sua estratégia atual contra a regra 3-2-1-1-0, descubra brechas e estime o custo de cópia externa na nuvem.',
      en: 'Audit your current setup against the 3-2-1-1-0 rule, spot missing copies and estimate offsite cloud storage cost.',
      es: 'Evalúe su esquema actual frente a la regla 3-2-1-1-0, detecte brechas y estime el costo de copia en la nube.',
    },
    href: {
      pt: '/pt/planejador-backup-3-2-1',
      en: '/en/backup-3-2-1-planner',
      es: '/es/planificador-backup-3-2-1',
    },
  },
  {
    id: 'zigbee-mesh',
    badge: { pt: 'Automação Local', en: 'Local Smart Home', es: 'Automatización Local' },
    name: {
      pt: 'Planejador de Malha Zigbee',
      en: 'Zigbee Mesh Planner',
      es: 'Planificador de Malla Zigbee',
    },
    summary: {
      pt: 'Calcule quantos roteadores na tomada sua casa precisa por área, andares e paredes e escolha o canal sem conflito Wi-Fi.',
      en: 'Calculate how many mains-powered Zigbee routers your home needs by area, floors and walls plus best Wi-Fi-safe channel.',
      es: 'Calcule cuántos routers Zigbee necesita según área, pisos y muros y elija el canal libre de interferencia Wi-Fi.',
    },
    href: {
      pt: '/pt/planejador-malha-zigbee',
      en: '/en/zigbee-mesh-planner',
      es: '/es/planificador-malla-zigbee',
    },
  },
  {
    id: 'home-maintenance',
    badge: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    name: {
      pt: 'Calendário de Manutenção da Casa',
      en: 'Home Maintenance Calendar',
      es: 'Calendario de Mantenimiento del Hogar',
    },
    summary: {
      pt: 'Gere uma agenda anual imprimível (mensal, trimestral, semestral e anual) adaptada para casa ou apartamento.',
      en: 'Generate a printable annual preventive schedule (monthly, quarterly, semiannual and annual) tailored to your home.',
      es: 'Genere una agenda anual imprimible (mensual, trimestral, semestral y anual) adaptada a su vivienda.',
    },
    href: {
      pt: '/pt/calendario-manutencao-casa',
      en: '/en/home-maintenance-calendar',
      es: '/es/calendario-mantenimiento-hogar',
    },
  },
  {
    id: 'scam-simulator',
    badge: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    name: {
      pt: 'Simulador de Golpes (Quiz)',
      en: 'Scam Simulator Quiz',
      es: 'Simulador de Estafas (Quiz)',
    },
    summary: {
      pt: 'Treine com mensagens reais simuladas (Pix, falso banco, SMS e WhatsApp) para reconhecer golpes em segundos.',
      en: 'Practice on realistic phishing, fake bank and WhatsApp messages to spot scams before clicking or paying.',
      es: 'Entrene con mensajes simulados reales (banco falso, SMS y WhatsApp) para detectar estafas al instante.',
    },
    href: {
      pt: '/pt/simulador-de-golpes',
      en: '/en/scam-simulator-quiz',
      es: '/es/simulador-de-estafas',
    },
  },
  {
    id: 'surname-variants',
    badge: { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' },
    name: {
      pt: 'Gerador de Variantes de Sobrenome',
      en: 'Surname Spelling Variants Generator',
      es: 'Generador de Variantes de Apellido',
    },
    summary: {
      pt: 'Gere grafias antigas e fonéticas prováveis de um sobrenome para destravar buscas no FamilySearch, cartórios e navios.',
      en: 'Generate likely historical and phonetic surname spellings for FamilySearch, passenger lists and civil registries.',
      es: 'Genere grafías antiguas y fonéticas probables de un apellido para buscar en FamilySearch y archivos civiles.',
    },
    href: {
      pt: '/pt/gerador-variantes-sobrenome',
      en: '/en/surname-variants-generator',
      es: '/es/generador-variantes-apellido',
    },
  },
  {
    id: 'bee-calendar',
    badge: { pt: 'Meliponicultura', en: 'Stingless Beekeeping', es: 'Meliponicultura' },
    name: {
      pt: 'Calendário do Meliponário',
      en: 'Stingless Bee Seasonal Calendar',
      es: 'Calendario del Meliponario',
    },
    summary: {
      pt: 'Escolha a espécie nativa e sua região para gerar a agenda anual imprimível de divisões, manejo térmico e colheita.',
      en: 'Pick your native stingless bee species and region to generate a printable seasonal management schedule.',
      es: 'Elija la especie nativa y su región para generar la agenda estacional imprimible de manejo y cosecha.',
    },
    href: {
      pt: '/pt/calendario-do-meliponario',
      en: '/en/stingless-bee-calendar',
      es: '/es/calendario-meliponario',
    },
  },
  {
    id: 'ac-btu',
    badge: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    name: {
      pt: 'Calculadora de BTUs de Ar-Condicionado',
      en: 'AC BTU Sizing Calculator',
      es: 'Calculadora de BTU de Aire Acondicionado',
    },
    summary: {
      pt: 'Dimensione os BTUs exatos conforme área, incidência de sol, pessoas e eletrônicos para escolher o aparelho Inverter ideal.',
      en: 'Size your AC unit accurately from room area, sun exposure, occupants and heat-emitting electronics.',
      es: 'Calcule los BTU exactos según área, sol, personas y equipos para elegir el aire Inverter ideal.',
    },
    href: {
      pt: '/pt/calculadora-btus-ar-condicionado',
      en: '/en/ac-btu-calculator',
      es: '/es/calculadora-btu-aire-acondicionado',
    },
  },
  {
    id: 'passphrase',
    badge: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    name: {
      pt: 'Gerador de Frase-Senha 100% Local',
      en: '100% Local Passphrase Generator',
      es: 'Generador de Frases-Contraseña Local',
    },
    summary: {
      pt: 'Crie frases-senhas fortes e fáceis de memorizar via Web Crypto API no navegador, com cálculo de entropia em bits.',
      en: 'Generate strong, memorable passphrases locally via Web Crypto API with instant bit-entropy readout.',
      es: 'Genere frases-contraseña seguras y memorables en su navegador con Web Crypto API y cálculo de entropía.',
    },
    href: {
      pt: '/pt/gerador-frase-senha',
      en: '/en/passphrase-generator',
      es: '/es/generador-frases-contrasena',
    },
  },
  {
    id: 'ups-sizing',
    badge: { pt: 'Homelab / Energia', en: 'Homelab / Power', es: 'Homelab / Energía' },
    name: {
      pt: 'Calculadora de Nobreak (UPS) e Bateria',
      en: 'UPS Sizing & Battery Runtime Calculator',
      es: 'Calculadora de UPS / Nobreak y Batería',
    },
    summary: {
      pt: 'Calcule a potência em VA e a bateria 12V ideais para manter seu NAS, mini PC e roteador protegidos em quedas de luz.',
      en: 'Calculate minimum VA rating and 12V battery capacity to keep your NAS, mini PC and router running during outages.',
      es: 'Calcule los VA mínimos y capacidad de batería 12V para proteger su NAS, mini PC y router ante cortes de luz.',
    },
    href: {
      pt: '/pt/calculadora-nobreak-ups',
      en: '/en/ups-sizing-runtime-calculator',
      es: '/es/calculadora-ups-nobreak',
    },
  },
  {
    id: 'hourly-rate',
    badge: { pt: 'Trabalho & Finanças', en: 'Work & Finance', es: 'Trabajo y Finanzas' },
    name: {
      pt: 'Calculadora de Valor da Hora (CLT × PJ / Freelance)',
      en: 'Hourly Rate Calculator (Employee vs Freelance)',
      es: 'Calculadora de Valor Hora (Empleado vs Freelance)',
    },
    summary: {
      pt: 'Descubra quanto vale sua hora real no CLT (com 13º, férias, FGTS e deslocamento) e quanto cobrar como PJ ou freelancer.',
      en: 'Compare your true employee hourly package against the minimum contractor or freelance rate needed to break even.',
      es: 'Compare su hora real como empleado frente a la tarifa mínima freelance necesaria tras impuestos y tiempo no facturable.',
    },
    href: {
      pt: '/pt/calculadora-valor-hora-trabalho',
      en: '/en/hourly-rate-calculator',
      es: '/es/calculadora-valor-hora-trabajo',
    },
  },
  {
    id: 'compound-interest',
    badge: { pt: 'Finanças Pessoais', en: 'Personal Finance', es: 'Finanzas Personales' },
    name: {
      pt: 'Calculadora de Juros Compostos (Aportes Mensais)',
      en: 'Compound Interest Calculator',
      es: 'Calculadora de Interés Compuesto',
    },
    summary: {
      pt: 'Simule valor inicial, aportes mensais e taxa anual efetiva para ver a evolução ano a ano do patrimônio e dos juros.',
      en: 'Simulate initial savings, monthly deposits and effective annual return with a clear year-by-year growth table.',
      es: 'Simule capital inicial, aportes mensuales y tasa anual efectiva con tabla de evolución año por año.',
    },
    href: {
      pt: '/pt/calculadora-juros-compostos',
      en: '/en/compound-interest-calculator',
      es: '/es/calculadora-interes-compuesto',
    },
  },
  {
    id: 'fuel-trip',
    badge: { pt: 'Vida Prática', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    name: {
      pt: 'Calculadora de Combustível (Álcool × Gasolina e Viagem)',
      en: 'Fuel & Road Trip Cost Calculator',
      es: 'Calculadora de Combustible y Costo de Viaje',
    },
    summary: {
      pt: 'Compare álcool vs gasolina pelo consumo real do seu carro e calcule o custo total da viagem com pedágios e rateio.',
      en: 'Compare ethanol vs gasoline using real km/L efficiency and split total road trip fuel and toll costs per passenger.',
      es: 'Compare etanol vs gasolina según el consumo real de su auto y divida el costo total del viaje con peajes.',
    },
    href: {
      pt: '/pt/calculadora-combustivel-viagem',
      en: '/en/fuel-trip-cost-calculator',
      es: '/es/calculadora-combustible-viaje',
    },
  },
  {
    id: 'loan-sac-price',
    badge: { pt: 'Finanças Pessoais', en: 'Personal Finance', es: 'Finanzas Personales' },
    name: {
      pt: 'Calculadora de Financiamento (SAC × Price + Amortização)',
      en: 'Mortgage & Loan Amortization Calculator',
      es: 'Calculadora de Préstamo (SAC × Price + Amortización)',
    },
    summary: {
      pt: 'Compare Tabela SAC e Price e simule quantos meses e juros você economiza com amortização extra mensal.',
      en: 'Compare fixed-payment vs decreasing-payment loans and see exact months and interest saved with extra monthly payments.',
      es: 'Compare sistema francés vs alemán y simule cuántos meses e intereses ahorra con abonos extra mensuales.',
    },
    href: {
      pt: '/pt/calculadora-financiamento-sac-price',
      en: '/en/mortgage-loan-amortization-calculator',
      es: '/es/calculadora-prestamo-amortizacion',
    },
  },
  {
    id: 'percentage-rule3',
    badge: { pt: 'Utilidades Diárias', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    name: {
      pt: 'Calculadora de Porcentagem, Desconto e Regra de Três',
      en: 'Percentage, Discount & Rule of Three Calculator',
      es: 'Calculadora de Porcentaje, Descuento y Regla de Tres',
    },
    summary: {
      pt: 'Calcule X% de Y, proporção percentual, preço com desconto ou aumento e regra de três simples na mesma tela.',
      en: 'Calculate X% of Y, percentage share, final discount or markup price and simple rule of three in one screen.',
      es: 'Calcule X% de Y, proporción porcentual, descuentos o aumentos y regla de tres simple en una sola pantalla.',
    },
    href: {
      pt: '/pt/calculadora-porcentagem-regra-de-tres',
      en: '/en/percentage-discount-calculator',
      es: '/es/calculadora-porcentaje-regla-de-tres',
    },
  },
  {
    id: 'bbq-party',
    badge: { pt: 'Vida Prática', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    name: {
      pt: 'Calculadora de Churrasco e Festa (Lista WhatsApp)',
      en: 'BBQ & Party Shopping List Calculator',
      es: 'Calculadora de Asado y Fiesta (Lista WhatsApp)',
    },
    summary: {
      pt: 'Calcule carnes, linguiça, carvão, gelo, pão de alho, bebidas e rateio por adulto com lista pronta para copiar.',
      en: 'Estimate beef, sausage, charcoal, ice, drinks and cost per adult with a ready-to-share shopping list.',
      es: 'Calcule carnes, chorizo, carbón, hielo, bebidas y costo por adulto con lista lista para compartir.',
    },
    href: {
      pt: '/pt/calculadora-de-churrasco',
      en: '/en/bbq-party-calculator',
      es: '/es/calculadora-de-asado',
    },
  },
]

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const base = getSiteUrl()
  const pageTitle =
    locale === 'en'
      ? 'Free PratiGuide Tools'
      : locale === 'es'
        ? 'Herramientas gratuitas de PratiGuide'
        : 'Ferramentas gratuitas do PratiGuide'
  return {
    title: formatSeoTitle(pageTitle),
    description:
      locale === 'en'
        ? '24 free browser-only PratiGuide tools: Homelab, Smart Home, Security, Home Repair, Beekeeping, Genealogy, Finance and Everyday Calculators.'
        : locale === 'es'
          ? '24 herramientas gratuitas de PratiGuide en el navegador: Homelab, Automatización, Seguridad, Hogar, Meliponicultura, Genealogía, Finanzas y Utilidades.'
          : '24 ferramentas gratuitas no navegador: Homelab, Automação, Segurança, Reparo, Meliponicultura, Genealogia, Finanças e Utilidades Diárias.',
    alternates: {
      canonical: `${base}/${locale}/ferramentas`,
      languages: {
        pt: `${base}/pt/ferramentas`,
        en: `${base}/en/ferramentas`,
        es: `${base}/es/ferramentas`,
        'x-default': `${base}/pt/ferramentas`,
      },
    },
  }
}

export default async function ToolsIndexPage({ params, searchParams }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const query = searchParams ? await searchParams : {}
  const rawCat = Array.isArray(query.cat) ? query.cat[0] : query.cat
  const initialCategory: CategoryKey =
    rawCat && VALID_CATEGORIES.has(rawCat as CategoryKey) ? (rawCat as CategoryKey) : 'all'
  const copy = uiCopy[locale]
  const introText =
    locale === 'en'
      ? 'Twenty-four practical tools covering all portal niches plus everyday finance & utilities, running 100% in your browser with zero sign-up.'
      : locale === 'es'
        ? 'Veinticuatro herramientas prácticas que cubren todos los nichos y utilidades del día a día, 100% en su navegador sin registro.'
        : 'Vinte e quatro ferramentas práticas cobrindo todos os nichos do portal e utilidades do dia a dia, rodando 100% no navegador e sem cadastro.'

  const localizedTools = HUB_TOOLS.map((t) => ({
    id: t.id,
    badge: t.badge[locale],
    name: t.name[locale],
    summary: t.summary[locale],
    href: t.href[locale],
  }))

  const kickerText =
    locale === 'en'
      ? '100% Browser / Free'
      : locale === 'es'
        ? '100% en el navegador / Gratis'
        : '100% no navegador / Grátis'
  const h1Prefix =
    locale === 'en'
      ? 'Free Tools'
      : locale === 'es'
        ? 'Herramientas'
        : 'Ferramentas'

  return (
    <main className="pg-tool-page">
      <div className="pg-tool-shell">
        <header className="pg-tool-hero">
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.tools}</span>
          </nav>
          <span className="pg-tool-kicker">{kickerText}</span>
          <h1>
            {h1Prefix} <span className="pg-tool-hero-accent">PratiGuide</span>
          </h1>
          <p className="pg-tool-hero-sub">{introText}</p>
        </header>

        <ToolsHubClient tools={localizedTools} locale={locale} initialCategory={initialCategory} />
      </div>
    </main>
  )
}
