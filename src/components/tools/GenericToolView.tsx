import { RichText } from '@payloadcms/richtext-lexical/react'
import { AcBtuCalculatorClient } from '@/components/tools/AcBtuCalculatorClient'
import { Backup321PlannerClient } from '@/components/tools/Backup321PlannerClient'
import { BbqPartyCalculatorClient } from '@/components/tools/BbqPartyCalculatorClient'
import { BeeCalendarClient } from '@/components/tools/BeeCalendarClient'
import { BeeHiveCalculatorClient } from '@/components/tools/BeeHiveCalculatorClient'
import { Breach24hPlanClient } from '@/components/tools/Breach24hPlanClient'
import { CompoundInterestCalculatorClient } from '@/components/tools/CompoundInterestCalculatorClient'
import { FlooringCalculatorClient } from '@/components/tools/FlooringCalculatorClient'
import { FuelTripCalculatorClient } from '@/components/tools/FuelTripCalculatorClient'
import { GenealogyToolClient } from '@/components/tools/GenealogyToolClient'
import { HomeMaintenanceCalendarClient } from '@/components/tools/HomeMaintenanceCalendarClient'
import { HomelabPowerCalculatorClient } from '@/components/tools/HomelabPowerCalculatorClient'
import { HourlyRateCalculatorClient } from '@/components/tools/HourlyRateCalculatorClient'
import { LoanSacPriceClient } from '@/components/tools/LoanSacPriceClient'
import { PaintCalculatorClient } from '@/components/tools/PaintCalculatorClient'
import { PassphraseGeneratorClient } from '@/components/tools/PassphraseGeneratorClient'
import { PercentageRule3Client } from '@/components/tools/PercentageRule3Client'
import { ScamSimulatorClient } from '@/components/tools/ScamSimulatorClient'
import { SurnameVariantsClient } from '@/components/tools/SurnameVariantsClient'
import { ToolAnalyticsBoundary } from '@/components/tools/ToolAnalyticsBoundary'
import { UpsSizingCalculatorClient } from '@/components/tools/UpsSizingCalculatorClient'
import { ZigbeeMeshPlannerClient } from '@/components/tools/ZigbeeMeshPlannerClient'
import { getSiteUrl, type Locale, uiCopy } from '@/lib/site'

type FaqItem = { id?: string | null; question: string; answer: string }

type ToolDoc = {
  id: number | string
  name: string
  slug: string
  component?: string | null
  intro?: unknown
  faq?: FaqItem[] | null
  seo?: { metaTitle?: string | null; metaDescription?: string | null } | null
  answer?: { directAnswer?: string | null } | null
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

const NICHE_META: Record<
  string,
  {
    kicker: Record<Locale, string>
    related: Record<Locale, Array<{ href: string; label: string }>>
  }
> = {
  paint: {
    kicker: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    related: {
      pt: [
        { href: '/pt/mofo-e-infiltracao-descubra-a-origem-antes-de-pintar-por-cima', label: 'Mofo e infiltração: descubra a origem antes de pintar por cima' },
        { href: '/pt/pequenos-reparos-que-evitam-obra-grande-os-10-sinais-para-agir-cedo', label: 'Pequenos reparos que evitam obra grande: os 10 sinais' },
        { href: '/pt/reparo-domestico-manutencao-da-casa', label: 'Todos os guias de Reparo Doméstico' },
      ],
      en: [
        { href: '/en/reparo-domestico-manutencao-da-casa', label: 'Browse all Home Repair & Maintenance guides' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/reparo-domestico-manutencao-da-casa', label: 'Ver todas las guías de Reparación del Hogar' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
  'bee-hive': {
    kicker: { pt: 'Meliponicultura', en: 'Stingless Beekeeping', es: 'Meliponicultura' },
    related: {
      pt: [
        { href: '/pt/caixa-modelo-inpa-ou-nordestina-medidas-certas-para-cada-especie', label: 'Caixa modelo INPA ou nordestina: medidas certas para cada espécie' },
        { href: '/pt/abelhas-sem-ferrao-para-iniciantes-o-que-sao-e-por-que-criar-em-casa', label: 'Abelhas sem ferrão para iniciantes: guia pilar' },
        { href: '/pt/meliponicultura-abelhas-sem-ferrao', label: 'Todos os guias de Meliponicultura' },
      ],
      en: [
        { href: '/en/inpa-or-northeastern-model-box-right-measures-for-each-species', label: 'INPA or Northeastern hive box: right measurements per species' },
        { href: '/en/meliponicultura-abelhas-sem-ferrao', label: 'Browse all Stingless Beekeeping guides' },
      ],
      es: [
        { href: '/es/inpa-o-cuadro-modelo-noreste-medidas-adecuadas-para-cada-especie', label: 'Caja modelo INPA o nordestina: medidas adecuadas por especie' },
        { href: '/es/meliponicultura-abelhas-sem-ferrao', label: 'Ver todas las guías de Meliponicultura' },
      ],
    },
  },
  genealogy: {
    kicker: { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' },
    related: {
      pt: [
        { href: '/pt/como-citar-fontes-na-genealogia-para-outra-pessoa-conseguir-conferir', label: 'Como citar fontes na genealogia para outra pessoa conferir' },
        { href: '/pt/livros-de-batismo-digitalizados-como-navegar-pagina-a-pagina-sem-se', label: 'Livros de batismo digitalizados: como navegar página a página' },
        { href: '/pt/genealogia-historia-da-familia', label: 'Todos os guias de Genealogia' },
      ],
      en: [
        { href: '/en/digitized-baptism-books-how-to-browse-page-by-page-without-getting-lost', label: 'Digitized baptism books: how to browse page by page' },
        { href: '/en/genealogia-historia-da-familia', label: 'Browse all Genealogy & Family History guides' },
      ],
      es: [
        { href: '/es/libros-de-bautismo-digitizados-como-navegar-pagina-por-pagina-sin-perderse', label: 'Libros de bautismo digitalizados: cómo navegar sin perderse' },
        { href: '/es/genealogia-historia-da-familia', label: 'Ver todas las guías de Genealogía' },
      ],
    },
  },
  'homelab-power': {
    kicker: { pt: 'Homelab / Energia', en: 'Homelab / Power', es: 'Homelab / Energía' },
    related: {
      pt: [
        { href: '/pt/calculadora-nas-raid', label: 'Calculadora NAS/RAID (capacidade útil e tolerância a falhas)' },
        { href: '/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-demais-em-energia', label: 'Mini PC ou PC antigo para homelab: como escolher sem gastar demais em energia' },
        { href: '/pt/homelab-self-hosting-nas', label: 'Todos os guias de Homelab e NAS' },
      ],
      en: [
        { href: '/en/nas-raid-calculator', label: 'NAS/RAID Capacity Calculator' },
        { href: '/en/homelab-self-hosting-nas', label: 'Browse all Homelab & NAS guides' },
      ],
      es: [
        { href: '/es/calculadora-nas-raid', label: 'Calculadora NAS/RAID' },
        { href: '/es/homelab-self-hosting-nas', label: 'Ver todas las guías de Homelab y NAS' },
      ],
    },
  },
  'breach-24h': {
    kicker: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    related: {
      pt: [
        { href: '/pt/ferramentas/checklist-seguranca-homelab', label: 'Gerador de Checklist de Segurança Digital' },
        { href: '/pt/autenticacao-em-duas-etapas-app-chave-fisica-e-por-que-sms-e-o-plano-b', label: 'Autenticação em duas etapas: app, chave física e por que SMS é plano B' },
        { href: '/pt/seguranca-digital-pratica', label: 'Todos os guias de Segurança Digital' },
      ],
      en: [
        { href: '/en/ferramentas/checklist-seguranca-homelab', label: 'Security Checklist Generator' },
        { href: '/en/seguranca-digital-pratica', label: 'Browse all Digital Security guides' },
      ],
      es: [
        { href: '/es/ferramentas/checklist-seguranca-homelab', label: 'Generador de Checklist de Seguridad' },
        { href: '/es/seguranca-digital-pratica', label: 'Ver todas las guías de Seguridad Digital' },
      ],
    },
  },
  flooring: {
    kicker: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    related: {
      pt: [
        { href: '/pt/calculadora-de-tinta', label: 'Calculadora de Tinta (litros e latas)' },
        { href: '/pt/pequenos-reparos-que-evitam-obra-grande-os-10-sinais-para-agir-cedo', label: 'Pequenos reparos que evitam obra grande: os 10 sinais' },
        { href: '/pt/reparo-domestico-manutencao-da-casa', label: 'Todos os guias de Reparo Doméstico' },
      ],
      en: [
        { href: '/en/paint-calculator', label: 'Paint Calculator (Liters & Cans)' },
        { href: '/en/reparo-domestico-manutencao-da-casa', label: 'Browse all Home Repair guides' },
      ],
      es: [
        { href: '/es/calculadora-de-pintura', label: 'Calculadora de Pintura (Litros y Latas)' },
        { href: '/es/reparo-domestico-manutencao-da-casa', label: 'Ver todas las guías de Reparación del Hogar' },
      ],
    },
  },
  'backup-321': {
    kicker: { pt: 'Homelab / Backup', en: 'Homelab / Backup', es: 'Homelab / Backup' },
    related: {
      pt: [
        { href: '/pt/calculadora-nas-raid', label: 'Calculadora NAS/RAID (capacidade útil e tolerância a falhas)' },
        { href: '/pt/calculadora-energia-homelab', label: 'Calculadora de Custo de Energia do Homelab' },
        { href: '/pt/homelab-self-hosting-nas', label: 'Todos os guias de Homelab e NAS' },
      ],
      en: [
        { href: '/en/nas-raid-calculator', label: 'NAS/RAID Capacity Calculator' },
        { href: '/en/homelab-power-cost-calculator', label: 'Homelab Power Cost Calculator' },
      ],
      es: [
        { href: '/es/calculadora-nas-raid', label: 'Calculadora NAS/RAID' },
        { href: '/es/calculadora-energia-homelab', label: 'Calculadora de Energía del Homelab' },
      ],
    },
  },
  'zigbee-mesh': {
    kicker: { pt: 'Automação Local', en: 'Local Smart Home', es: 'Automatización Local' },
    related: {
      pt: [
        { href: '/pt/ferramentas/comparador-zigbee', label: 'Comparador Zigbee, Thread e Matter' },
        { href: '/pt/automacao-residencial-local-sem-nuvem', label: 'Todos os guias de Automação Residencial Local' },
      ],
      en: [
        { href: '/en/ferramentas/comparador-zigbee', label: 'Zigbee, Thread & Matter Comparator' },
        { href: '/en/automacao-residencial-local-sem-nuvem', label: 'Browse all Local Smart Home guides' },
      ],
      es: [
        { href: '/es/ferramentas/comparador-zigbee', label: 'Comparador Zigbee, Thread y Matter' },
        { href: '/es/automacao-residencial-local-sem-nuvem', label: 'Ver todas las guías de Automatización Local' },
      ],
    },
  },
  'home-maintenance': {
    kicker: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    related: {
      pt: [
        { href: '/pt/calculadora-de-tinta', label: 'Calculadora de Tinta (litros e latas)' },
        { href: '/pt/calculadora-de-piso', label: 'Calculadora de Piso e Revestimento' },
        { href: '/pt/reparo-domestico-manutencao-da-casa', label: 'Todos os guias de Reparo Doméstico' },
      ],
      en: [
        { href: '/en/paint-calculator', label: 'Paint Calculator' },
        { href: '/en/flooring-tile-calculator', label: 'Flooring & Tile Calculator' },
      ],
      es: [
        { href: '/es/calculadora-de-pintura', label: 'Calculadora de Pintura' },
        { href: '/es/calculadora-de-pisos', label: 'Calculadora de Pisos' },
      ],
    },
  },
  'scam-simulator': {
    kicker: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    related: {
      pt: [
        { href: '/pt/plano-24h-apos-vazamento', label: 'Plano das Primeiras 24h após Vazamento' },
        { href: '/pt/ferramentas/checklist-seguranca-homelab', label: 'Gerador de Checklist de Segurança' },
        { href: '/pt/seguranca-digital-pratica', label: 'Todos os guias de Segurança Digital' },
      ],
      en: [
        { href: '/en/data-breach-24h-action-plan', label: 'First 24h Data Breach Action Plan' },
        { href: '/en/seguranca-digital-pratica', label: 'Browse all Digital Security guides' },
      ],
      es: [
        { href: '/es/plan-24h-tras-filtracion', label: 'Plan de 24h tras Filtración' },
        { href: '/es/seguranca-digital-pratica', label: 'Ver todas las guías de Seguridad Digital' },
      ],
    },
  },
  'surname-variants': {
    kicker: { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' },
    related: {
      pt: [
        { href: '/pt/gerador-citacao-genealogica', label: 'Gerador de Citação e Datas Genealógicas' },
        { href: '/pt/genealogia-historia-da-familia', label: 'Todos os guias de Genealogia' },
      ],
      en: [
        { href: '/en/genealogy-citation-generator', label: 'Genealogy Citation & Birth Year Tool' },
        { href: '/en/genealogia-historia-da-familia', label: 'Browse all Genealogy guides' },
      ],
      es: [
        { href: '/es/generador-citas-genealogicas', label: 'Generador de Citas Genealógicas' },
        { href: '/es/genealogia-historia-da-familia', label: 'Ver todas las guías de Genealogía' },
      ],
    },
  },
  'bee-calendar': {
    kicker: { pt: 'Meliponicultura', en: 'Stingless Beekeeping', es: 'Meliponicultura' },
    related: {
      pt: [
        { href: '/pt/calculadora-caixa-abelha', label: 'Calculadora de Caixa Racional (INPA / Nordestina)' },
        { href: '/pt/meliponicultura-abelhas-sem-ferrao', label: 'Todos os guias de Meliponicultura' },
      ],
      en: [
        { href: '/en/stingless-bee-hive-calculator', label: 'Stingless Bee Hive Box Calculator' },
        { href: '/en/meliponicultura-abelhas-sem-ferrao', label: 'Browse all Stingless Beekeeping guides' },
      ],
      es: [
        { href: '/es/calculadora-caja-abejas', label: 'Calculadora de Caja Racional' },
        { href: '/es/meliponicultura-abelhas-sem-ferrao', label: 'Ver todas las guías de Meliponicultura' },
      ],
    },
  },
  'ac-btu': {
    kicker: { pt: 'Reparo Doméstico', en: 'Home Repair', es: 'Reparación del Hogar' },
    related: {
      pt: [
        { href: '/pt/calendario-manutencao-casa', label: 'Calendário de Manutenção da Casa' },
        { href: '/pt/calculadora-de-tinta', label: 'Calculadora de Tinta (litros e latas)' },
        { href: '/pt/reparo-domestico-manutencao-da-casa', label: 'Todos os guias de Reparo Doméstico' },
      ],
      en: [
        { href: '/en/home-maintenance-calendar', label: 'Home Maintenance Calendar' },
        { href: '/en/reparo-domestico-manutencao-da-casa', label: 'Browse all Home Repair guides' },
      ],
      es: [
        { href: '/es/calendario-mantenimiento-hogar', label: 'Calendario de Mantenimiento del Hogar' },
        { href: '/es/reparo-domestico-manutencao-da-casa', label: 'Ver todas las guías del Hogar' },
      ],
    },
  },
  passphrase: {
    kicker: { pt: 'Segurança Digital', en: 'Digital Security', es: 'Seguridad Digital' },
    related: {
      pt: [
        { href: '/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem', label: 'Gerenciador de senhas para a família: guia pilar' },
        { href: '/pt/simulador-de-golpes', label: 'Simulador de Golpes (Quiz)' },
        { href: '/pt/plano-24h-apos-vazamento', label: 'Plano 24h após Vazamento' },
      ],
      en: [
        { href: '/en/scam-simulator-quiz', label: 'Scam Simulator Quiz' },
        { href: '/en/data-breach-24h-action-plan', label: 'First 24h Data Breach Action Plan' },
      ],
      es: [
        { href: '/es/simulador-de-estafas', label: 'Simulador de Estafas' },
        { href: '/es/plan-24h-tras-filtracion', label: 'Plan 24h tras Filtración' },
      ],
    },
  },
  'ups-sizing': {
    kicker: { pt: 'Homelab / Energia', en: 'Homelab / Power', es: 'Homelab / Energía' },
    related: {
      pt: [
        { href: '/pt/calculadora-energia-homelab', label: 'Calculadora de Custo de Energia do Homelab' },
        { href: '/pt/calculadora-nas-raid', label: 'Calculadora NAS/RAID' },
        { href: '/pt/planejador-backup-3-2-1', label: 'Planejador de Backup 3-2-1' },
      ],
      en: [
        { href: '/en/homelab-power-cost-calculator', label: 'Homelab Power Cost Calculator' },
        { href: '/en/nas-raid-calculator', label: 'NAS/RAID Capacity Calculator' },
      ],
      es: [
        { href: '/es/calculadora-energia-homelab', label: 'Calculadora de Energía del Homelab' },
        { href: '/es/calculadora-nas-raid', label: 'Calculadora NAS/RAID' },
      ],
    },
  },
  'hourly-rate': {
    kicker: { pt: 'Trabalho & Finanças', en: 'Work & Finance', es: 'Trabajo y Finanzas' },
    related: {
      pt: [
        { href: '/pt/calculadora-juros-compostos', label: 'Calculadora de Juros Compostos (Aportes Mensais)' },
        { href: '/pt/calculadora-combustivel-viagem', label: 'Calculadora de Combustível e Custo de Viagem' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas do PratiGuide' },
      ],
      en: [
        { href: '/en/compound-interest-calculator', label: 'Compound Interest Calculator' },
        { href: '/en/ferramentas', label: 'Browse all free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-interes-compuesto', label: 'Calculadora de Interés Compuesto' },
        { href: '/es/ferramentas', label: 'Ver todas las herramientas gratuitas' },
      ],
    },
  },
  'compound-interest': {
    kicker: { pt: 'Finanças Pessoais', en: 'Personal Finance', es: 'Finanzas Personales' },
    related: {
      pt: [
        { href: '/pt/calculadora-valor-hora-trabalho', label: 'Calculadora de Valor da Hora (CLT × PJ / Freelance)' },
        { href: '/pt/calculadora-combustivel-viagem', label: 'Calculadora de Combustível e Viagem' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas' },
      ],
      en: [
        { href: '/en/hourly-rate-calculator', label: 'Hourly Rate Calculator (Employee vs Freelance)' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-valor-hora-trabajo', label: 'Calculadora de Valor de la Hora' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
  'fuel-trip': {
    kicker: { pt: 'Vida Prática', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    related: {
      pt: [
        { href: '/pt/calculadora-valor-hora-trabalho', label: 'Calculadora de Valor da Hora (CLT × PJ)' },
        { href: '/pt/calculadora-juros-compostos', label: 'Calculadora de Juros Compostos' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas' },
      ],
      en: [
        { href: '/en/hourly-rate-calculator', label: 'Hourly Rate Calculator' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-valor-hora-trabajo', label: 'Calculadora de Valor Hora' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
  'loan-sac-price': {
    kicker: { pt: 'Finanças Pessoais', en: 'Personal Finance', es: 'Finanzas Personales' },
    related: {
      pt: [
        { href: '/pt/calculadora-juros-compostos', label: 'Calculadora de Juros Compostos' },
        { href: '/pt/calculadora-valor-hora-trabalho', label: 'Calculadora de Valor da Hora (CLT × PJ)' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas' },
      ],
      en: [
        { href: '/en/compound-interest-calculator', label: 'Compound Interest Calculator' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-interes-compuesto', label: 'Calculadora de Interés Compuesto' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
  'percentage-rule3': {
    kicker: { pt: 'Utilidades Diárias', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    related: {
      pt: [
        { href: '/pt/calculadora-juros-compostos', label: 'Calculadora de Juros Compostos' },
        { href: '/pt/calculadora-valor-hora-trabalho', label: 'Calculadora de Valor da Hora' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas' },
      ],
      en: [
        { href: '/en/hourly-rate-calculator', label: 'Hourly Rate Calculator' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-valor-hora-trabajo', label: 'Calculadora de Valor Hora' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
  'bbq-party': {
    kicker: { pt: 'Vida Prática', en: 'Everyday Utilities', es: 'Utilidades Diarias' },
    related: {
      pt: [
        { href: '/pt/calculadora-combustivel-viagem', label: 'Calculadora de Combustível e Viagem' },
        { href: '/pt/calculadora-porcentagem-regra-de-tres', label: 'Calculadora de Porcentagem e Regra de Três' },
        { href: '/pt/ferramentas', label: 'Ver todas as ferramentas gratuitas' },
      ],
      en: [
        { href: '/en/fuel-trip-cost-calculator', label: 'Fuel & Road Trip Cost Calculator' },
        { href: '/en/ferramentas', label: 'All free PratiGuide tools' },
      ],
      es: [
        { href: '/es/calculadora-combustible-viaje', label: 'Calculadora de Combustible y Viaje' },
        { href: '/es/ferramentas', label: 'Todas las herramientas gratuitas' },
      ],
    },
  },
}

export function GenericToolView({
  tool,
  locale,
  isDraftPreview,
}: {
  tool: ToolDoc
  locale: Locale
  isDraftPreview: boolean
}) {
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  const canonicalUrl = `${base}/${locale}/${tool.slug}`
  const component = tool.component ?? ''
  const meta = NICHE_META[component]
  const faqs = Array.isArray(tool.faq) ? tool.faq.filter((f) => f?.question && f?.answer) : []

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: tool.name,
      description: tool.seo?.metaDescription ?? tool.answer?.directAnswer ?? '',
      url: canonicalUrl,
      inLanguage: locale === 'pt' ? 'pt-BR' : locale,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: locale === 'pt' ? 'BRL' : 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${locale}` },
        { '@type': 'ListItem', position: 2, name: copy.tools, item: `${base}/${locale}/ferramentas` },
        { '@type': 'ListItem', position: 3, name: tool.name, item: canonicalUrl },
      ],
    },
  ]

  if (faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    })
  }

  return (
    <main className="pg-tool-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      {isDraftPreview ? (
        <div className="raid-draft-banner" role="status">
          <div className="site-container raid-draft-banner-inner">
            <span>Draft preview</span>
            <a href={`/api/exit-draft?redirect=/${locale}`}>Exit</a>
          </div>
        </div>
      ) : null}

      <div className="pg-tool-shell">
        <header className="pg-tool-hero">
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <a href={`/${locale}/ferramentas`}>{copy.tools}</a>
            <span>/</span>
            <span className="current">{tool.name}</span>
          </nav>
          <span className="pg-tool-kicker">{meta?.kicker[locale] ?? copy.tools}</span>
          <h1>{tool.name}</h1>
          {tool.answer?.directAnswer ? (
            <p className="pg-tool-hero-sub">{tool.answer.directAnswer}</p>
          ) : null}
        </header>

        {tool.intro && typeof tool.intro === 'object' ? (
          <div className="raid-intro-prose prose" style={{ marginBottom: 20 }}>
            <RichText data={tool.intro as Parameters<typeof RichText>[0]['data']} disableContainer />
          </div>
        ) : null}

        <ToolAnalyticsBoundary
          toolId={component}
          locale={locale}
          category={meta?.kicker.en?.toLowerCase().replace(/[^a-z0-9]+/g, '_') ?? 'tools'}
        >
          {component === 'paint' ? <PaintCalculatorClient locale={locale} /> : null}
          {component === 'bee-hive' ? <BeeHiveCalculatorClient locale={locale} /> : null}
          {component === 'genealogy' ? <GenealogyToolClient locale={locale} /> : null}
          {component === 'homelab-power' ? <HomelabPowerCalculatorClient locale={locale} /> : null}
          {component === 'breach-24h' ? <Breach24hPlanClient locale={locale} /> : null}
          {component === 'flooring' ? <FlooringCalculatorClient locale={locale} /> : null}
          {component === 'backup-321' ? <Backup321PlannerClient locale={locale} /> : null}
          {component === 'zigbee-mesh' ? <ZigbeeMeshPlannerClient locale={locale} /> : null}
          {component === 'home-maintenance' ? <HomeMaintenanceCalendarClient locale={locale} /> : null}
          {component === 'scam-simulator' ? <ScamSimulatorClient locale={locale} /> : null}
          {component === 'surname-variants' ? <SurnameVariantsClient locale={locale} /> : null}
          {component === 'bee-calendar' ? <BeeCalendarClient locale={locale} /> : null}
          {component === 'ac-btu' ? <AcBtuCalculatorClient locale={locale} /> : null}
          {component === 'passphrase' ? <PassphraseGeneratorClient locale={locale} /> : null}
          {component === 'ups-sizing' ? <UpsSizingCalculatorClient locale={locale} /> : null}
          {component === 'hourly-rate' ? <HourlyRateCalculatorClient locale={locale} /> : null}
          {component === 'compound-interest' ? <CompoundInterestCalculatorClient locale={locale} /> : null}
          {component === 'fuel-trip' ? <FuelTripCalculatorClient locale={locale} /> : null}
          {component === 'loan-sac-price' ? <LoanSacPriceClient locale={locale} /> : null}
          {component === 'percentage-rule3' ? <PercentageRule3Client locale={locale} /> : null}
          {component === 'bbq-party' ? <BbqPartyCalculatorClient locale={locale} /> : null}
        </ToolAnalyticsBoundary>

        {faqs.length > 0 ? (
          <section className="raid-section raid-faq-section" style={{ marginTop: 28 }}>
            <h2>{locale === 'en' ? 'Frequently asked questions' : locale === 'es' ? 'Preguntas frecuentes' : 'Perguntas frequentes'}</h2>
            <div className="raid-faq-list">
              {faqs.map((item, idx) => (
                <article key={item.id ?? idx} className="pg-tool-card" style={{ padding: 18 }}>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem' }}>{item.question}</h3>
                  <p style={{ margin: 0 }}>{item.answer}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {meta?.related[locale]?.length ? (
          <section className="pg-tool-card" style={{ marginTop: 24 }}>
            <h2 className="pg-tool-card-title" style={{ marginBottom: 10 }}>
              {locale === 'en' ? 'Related guides' : locale === 'es' ? 'Guías relacionadas' : 'Guias relacionados'}
            </h2>
            <ul className="raid-links-list" style={{ marginBottom: 0 }}>
              {meta.related[locale].map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  )
}
