import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { formatSeoTitle, getSiteUrl, isLocale, type Locale, uiCopy } from '@/lib/site'

export const revalidate = 86400

type Args = { params: Promise<{ locale: string }> }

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
]

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  const base = getSiteUrl()
  return {
    title: formatSeoTitle(`${copy.tools} gratuitas do PratiGuide`),
    description:
      locale === 'en'
        ? '6 free browser-only PratiGuide tools across all 6 niches: NAS/RAID, Zigbee, Security, Paint, Bee Hive and Genealogy.'
        : locale === 'es'
          ? '6 herramientas gratuitas de PratiGuide en el navegador: NAS/RAID, Zigbee, Seguridad, Pintura, Caja de Abejas y Genealogía.'
          : '6 ferramentas gratuitas no navegador para todos os nichos do PratiGuide: NAS/RAID, Zigbee, Segurança, Tinta, Caixa de Abelhas e Genealogia.',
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

export default async function ToolsIndexPage({ params }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const copy = uiCopy[locale]
  const openLabel =
    locale === 'en' ? 'Open tool' : locale === 'es' ? 'Abrir herramienta' : 'Abrir ferramenta'
  const introText =
    locale === 'en'
      ? 'Six practical tools (one for each portal niche) running 100% in your browser with zero sign-up, instant visual feedback and copyable summaries.'
      : locale === 'es'
        ? 'Seis herramientas prácticas (una por cada nicho) que funcionan 100% en su navegador sin registro, con respuesta visual inmediata y resúmenes copiables.'
        : 'Seis ferramentas práticas (uma para cada nicho do portal) rodando 100% no navegador, sem cadastro, com resultado visual imediato e resumo copiável.'

  return (
    <main className="pg-tool-page">
      <div className="pg-tool-shell">
        <header className="pg-tool-hero">
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: 12 }}>
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.tools}</span>
          </nav>
          <span className="pg-tool-kicker">100% Browser / Free</span>
          <h1>
            {copy.tools} <span className="pg-tool-hero-accent">PratiGuide</span>
          </h1>
          <p className="pg-tool-hero-sub">{introText}</p>
        </header>

        <div className="pg-hub-grid">
          {HUB_TOOLS.map((tool) => (
            <article className="pg-hub-card" key={tool.id}>
              <div>
                <span className="pg-badge pg-badge-teal-soft">{tool.badge[locale]}</span>
                <h2>{tool.name[locale]}</h2>
                <p>{tool.summary[locale]}</p>
              </div>
              <a className="pg-btn-teal" href={tool.href[locale]}>
                {openLabel} →
              </a>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
