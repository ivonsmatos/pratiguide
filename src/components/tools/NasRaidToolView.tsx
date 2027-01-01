import { RichText } from '@payloadcms/richtext-lexical/react'
import { NasRaidCalculatorClient } from '@/components/tools/NasRaidCalculatorClient'
import type { AffiliateProduct, AffiliateRuntimeConfig } from '@/lib/affiliates'
import { parseRaidQueryParams } from '@/lib/raid'
import { getSiteUrl, type Locale, uiCopy } from '@/lib/site'

type FaqItem = {
  id?: string | null
  question: string
  answer: string
}

type ToolDoc = {
  id: number | string
  name: string
  slug: string
  component?: string | null
  intro?: unknown
  description?: unknown
  faq?: FaqItem[] | null
  seo?: {
    metaTitle?: string | null
    metaDescription?: string | null
  } | null
  answer?: {
    directAnswer?: string | null
  } | null
  _status?: string | null
}

type Props = {
  tool: ToolDoc
  locale: Locale
  isDraftPreview: boolean
  searchParams?: Record<string, string | string[] | undefined>
  affiliateProducts?: AffiliateProduct[]
  affiliateConfig?: AffiliateRuntimeConfig
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

const EDITORIAL_COPY: Record<
  Locale,
  {
    draftBanner: string
    exitDraft: string
    howToReadTitle: string
    howToReadParagraphs: string[]
    formulaTitle: string
    formulaIntro: string
    formulaHeaders: [string, string, string, string]
    formulaRows: Array<[string, string, string, string]>
    faqTitle: string
    sourcesTitle: string
    sources: Array<{ title: string; url: string; publisher: string }>
    relatedLinksIntro: string
    relatedLinks: Array<{ href: string; label: string }>
    nextStepKicker: string
    nextStepTitle: string
    nextStepDesc: string
    nextStepEmailLabel: string
    nextStepPlaceholder: string
    nextStepButton: string
    offerCurrency: string
  }
> = {
  pt: {
    draftBanner: 'Modo de revisão (rascunho): esta página ainda não está publicada para visitantes.',
    exitDraft: 'Sair da pré-visualização',
    howToReadTitle: 'Como ler o resultado (e por que o sistema mostra menos espaço)',
    howToReadParagraphs: [
      'A tabela compara os cinco níveis RAID mais usados em NAS doméstico usando exatamente a mesma quantidade de discos e capacidade bruta. Compare sempre duas colunas juntas: capacidade útil e quantos discos podem falhar sem perda do volume. Um arranjo com eficiência de 100% (RAID 0) não oferece proteção alguma.',
      'Por que o sistema operacional mostra menos espaço do que a etiqueta do disco? Fabricantes vendem discos em terabytes decimais (1 TB = 10^12 bytes), enquanto sistemas como TrueNAS, Windows e Linux exibem tebibytes binários (1 TiB = 2^40 bytes). Um disco de 8 TB aparece como cerca de 7,28 TiB, e um volume útil de 24 TB aparece como 21,83 TiB. Isso é normal e não indica disco com defeito.',
      'Erro comum no homelab: contar apenas com RAID e desligar o backup externo. Se você apagar uma pasta por engano, sofrer ransomware ou perder a fonte do NAS em um surto elétrico, o RAID replica o problema em todos os discos ao mesmo tempo. Além disso, em discos grandes (8 TB ou mais), a reconstrução de RAID 5 leva horas de leitura intensa, motivo pelo qual RAID 6 ou RAID 10 reduzem o risco durante o rebuild.',
    ],
    formulaTitle: 'Fórmulas usadas no cálculo',
    formulaIntro:
      'Com n discos de s TB cada (capacidade bruta = n × s), a conversão de TB para TiB aplica o fator exato 10^12 / 2^40 (aproximadamente 0,9095) antes de arredondar para exibição:',
    formulaHeaders: ['Nível', 'Capacidade útil', 'Espaço de proteção', 'Falhas toleradas'],
    formulaRows: [
      ['RAID 0 (2+ discos)', 'n × s', '0', '0'],
      ['RAID 1 (2+ discos)', 's (espelho de todos)', '(n - 1) × s', 'n - 1'],
      ['RAID 5 (3+ discos)', '(n - 1) × s', 's', '1'],
      ['RAID 6 (4+ discos)', '(n - 2) × s', '2 × s', '2'],
      ['RAID 10 (par, 4+ discos)', '(n / 2) × s', '(n / 2) × s', '1 garantida (até n / 2 em pares distintos)'],
    ],
    faqTitle: 'Perguntas frequentes',
    sourcesTitle: 'Fontes e guias relacionados',
    sources: [
      {
        title: 'IEC 80000-13: Prefixos binários (TiB) vs. prefixos decimais (TB)',
        url: 'https://www.iec.ch/prefixes-binary-multiples',
        publisher: 'IEC',
      },
      {
        title: 'SNIA Dictionary: Definições oficiais de RAID 0, 1, 5, 6 e 10',
        url: 'https://www.snia.org/education/online-dictionary',
        publisher: 'SNIA',
      },
      {
        title: 'Linux RAID Wiki: Planejamento de arranjos e reconstrução (mdadm)',
        url: 'https://raid.wiki.kernel.org/',
        publisher: 'Kernel.org',
      },
    ],
    relatedLinksIntro: 'Para aprofundar antes de comprar os discos do seu servidor:',
    relatedLinks: [
      {
        href: '/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar',
        label: 'Guia pilar de NAS caseiro: o que é, para que serve e quando vale a pena montar',
      },
      {
        href: '/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade',
        label: 'RAID 0, 1, 5, 6 e 10 explicado: qual nível protege seus arquivos de verdade',
      },
      {
        href: '/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez',
        label: 'Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez',
      },
      {
        href: '/pt/homelab-self-hosting-nas',
        label: 'Todos os guias da categoria Homelab, Self-hosting e NAS',
      },
    ],
    nextStepKicker: 'Próximo passo',
    nextStepTitle: 'Receba novos guias de homelab e o checklist de compra de discos',
    nextStepDesc:
      'Assine a newsletter do PratiGuide usando esta calculadora NAS/RAID como ponto de partida: um resumo prático por semana, sem spam e com foco em decisões testadas.',
    nextStepEmailLabel: 'Seu melhor e-mail',
    nextStepPlaceholder: 'voce@exemplo.com',
    nextStepButton: 'Entrar na newsletter',
    offerCurrency: 'BRL',
  },
  en: {
    draftBanner: 'Draft preview mode: this page is not published to public visitors yet.',
    exitDraft: 'Exit preview',
    howToReadTitle: 'How to read the result (and why your OS shows less space)',
    howToReadParagraphs: [
      'The table compares the five common NAS RAID levels for the exact same drive count and raw capacity. Always read two columns together: usable capacity and how many drives can fail without losing the volume. A 100% efficient array (RAID 0) provides zero fault protection.',
      'Why does your operating system show less space than the drive label? Drive manufacturers measure capacity in decimal terabytes (1 TB = 10^12 bytes), while TrueNAS, Windows and Linux report binary tebibytes (1 TiB = 2^40 bytes). An 8 TB drive shows about 7.28 TiB, and a 24 TB usable volume shows 21.83 TiB. This is expected and does not mean the drive is defective.',
      'A common homelab mistake is treating RAID as a backup. If you delete a folder by accident, get hit by malware, or lose the NAS power supply in a surge, RAID replicates the loss across every drive. On large drives (8 TB and up), RAID 5 rebuilds also take hours of sustained reads, so RAID 6 or RAID 10 lowers risk during recovery.',
    ],
    formulaTitle: 'Formulas used by this calculator',
    formulaIntro:
      'For n drives of s TB each (raw capacity = n × s), TB to TiB conversion uses the exact factor 10^12 / 2^40 (about 0.9095) and rounds only for display:',
    formulaHeaders: ['Level', 'Usable capacity', 'Protection space', 'Faults tolerated'],
    formulaRows: [
      ['RAID 0 (2+ drives)', 'n × s', '0', '0'],
      ['RAID 1 (2+ drives)', 's (full mirror)', '(n - 1) × s', 'n - 1'],
      ['RAID 5 (3+ drives)', '(n - 1) × s', 's', '1'],
      ['RAID 6 (4+ drives)', '(n - 2) × s', '2 × s', '2'],
      ['RAID 10 (even, 4+ drives)', '(n / 2) × s', '(n / 2) × s', '1 guaranteed (up to n / 2 in distinct pairs)'],
    ],
    faqTitle: 'Frequently asked questions',
    sourcesTitle: 'Sources and related guides',
    sources: [
      {
        title: 'IEC 80000-13: Binary prefixes (TiB) vs. decimal prefixes (TB)',
        url: 'https://www.iec.ch/prefixes-binary-multiples',
        publisher: 'IEC',
      },
      {
        title: 'SNIA Dictionary: Official definitions of RAID 0, 1, 5, 6 and 10',
        url: 'https://www.snia.org/education/online-dictionary',
        publisher: 'SNIA',
      },
      {
        title: 'Linux RAID Wiki: Array sizing and rebuild considerations (mdadm)',
        url: 'https://raid.wiki.kernel.org/',
        publisher: 'Kernel.org',
      },
    ],
    relatedLinksIntro: 'Go deeper before buying drives for your home server:',
    relatedLinks: [
      {
        href: '/en/homemade-nas-what-it-is-what-it-s-for-and-when-it-s-worth',
        label: 'Homemade NAS pillar guide: what it is, what it is for and when it is worth building',
      },
      {
        href: '/en/raid-0-1-5-6-and-10-explained-which-protects-your-files-for-real',
        label: 'RAID 0, 1, 5, 6 and 10 explained: which level actually protects your files',
      },
      {
        href: '/en/3-2-1-backup-on-homelab-the-rule-that-avoids-losing-everything-at-once',
        label: '3-2-1 backup in the homelab: the rule that prevents losing everything at once',
      },
      {
        href: '/en/homelab-self-hosting-nas',
        label: 'Browse all Homelab, Self-hosting and NAS guides',
      },
    ],
    nextStepKicker: 'Next step',
    nextStepTitle: 'Get practical homelab guides and our drive-buying checklist',
    nextStepDesc:
      'Subscribe to the PratiGuide newsletter with this NAS/RAID calculator as your starting point: one concise, tested guide per week, zero spam.',
    nextStepEmailLabel: 'Your email address',
    nextStepPlaceholder: 'you@example.com',
    nextStepButton: 'Subscribe to newsletter',
    offerCurrency: 'USD',
  },
  es: {
    draftBanner: 'Modo de vista previa (borrador): esta página aún no está publicada para visitantes.',
    exitDraft: 'Salir de la vista previa',
    howToReadTitle: 'Cómo leer el resultado (y por qué el sistema muestra menos espacio)',
    howToReadParagraphs: [
      'La tabla compara los cinco niveles RAID más usados en un NAS doméstico con la misma cantidad de discos y capacidad bruta. Observe siempre dos columnas juntas: capacidad útil y cuántos discos pueden fallar sin perder el volumen. Un arreglo con 100% de eficiencia (RAID 0) no ofrece protección.',
      '¿Por qué el sistema operativo muestra menos espacio que la etiqueta del disco? Los fabricantes miden en terabytes decimales (1 TB = 10^12 bytes), mientras que TrueNAS, Windows y Linux muestran tebibytes binarios (1 TiB = 2^40 bytes). Un disco de 8 TB aparece como unos 7,28 TiB y un volumen útil de 24 TB aparece como 21,83 TiB. Es normal y no indica un disco defectuoso.',
      'Un error común en el homelab es confiar solo en RAID y olvidar el respaldo externo. Si borra una carpeta por accidente, sufre malware o pierde el NAS por una falla eléctrica, RAID replica la pérdida en todos los discos. Además, en discos grandes (8 TB o más), reconstruir RAID 5 exige horas de lectura intensa, por lo que RAID 6 o RAID 10 reducen el riesgo durante la recuperación.',
    ],
    formulaTitle: 'Fórmulas usadas en el cálculo',
    formulaIntro:
      'Con n discos de s TB cada uno (capacidad bruta = n × s), la conversión de TB a TiB usa el factor exacto 10^12 / 2^40 (aproximadamente 0,9095) y solo redondea al mostrar:',
    formulaHeaders: ['Nivel', 'Capacidad útil', 'Espacio de protección', 'Fallas toleradas'],
    formulaRows: [
      ['RAID 0 (2+ discos)', 'n × s', '0', '0'],
      ['RAID 1 (2+ discos)', 's (espejo total)', '(n - 1) × s', 'n - 1'],
      ['RAID 5 (3+ discos)', '(n - 1) × s', 's', '1'],
      ['RAID 6 (4+ discos)', '(n - 2) × s', '2 × s', '2'],
      ['RAID 10 (par, 4+ discos)', '(n / 2) × s', '(n / 2) × s', '1 garantizada (hasta n / 2 en pares distintos)'],
    ],
    faqTitle: 'Preguntas frecuentes',
    sourcesTitle: 'Fuentes y guías relacionadas',
    sources: [
      {
        title: 'IEC 80000-13: Prefijos binarios (TiB) frente a prefijos decimales (TB)',
        url: 'https://www.iec.ch/prefixes-binary-multiples',
        publisher: 'IEC',
      },
      {
        title: 'SNIA Dictionary: Definiciones oficiales de RAID 0, 1, 5, 6 y 10',
        url: 'https://www.snia.org/education/online-dictionary',
        publisher: 'SNIA',
      },
      {
        title: 'Linux RAID Wiki: Planificación de arreglos y reconstrucción (mdadm)',
        url: 'https://raid.wiki.kernel.org/',
        publisher: 'Kernel.org',
      },
    ],
    relatedLinksIntro: 'Para profundizar antes de comprar los discos de su servidor:',
    relatedLinks: [
      {
        href: '/es/nas-casero-lo-que-es-lo-que-es-y-cuando-vale',
        label: 'Guía pilar de NAS casero: qué es, para qué sirve y cuándo vale la pena',
      },
      {
        href: '/es/raid-0-1-5-6-y-10-explico-que-protege-sus-archivos-de-forma-real',
        label: 'RAID 0, 1, 5, 6 y 10 explicado: qué nivel protege sus archivos de verdad',
      },
      {
        href: '/es/3-2-1-backup-en-homelab-la-regla-que-evita-perder-todo-a-la-vez',
        label: 'Backup 3-2-1 en el homelab: la regla que evita perder todo de una vez',
      },
      {
        href: '/es/homelab-self-hosting-nas',
        label: 'Todas las guías de la categoría Homelab, Self-hosting y NAS',
      },
    ],
    nextStepKicker: 'Próximo paso',
    nextStepTitle: 'Recibe nuevas guías de homelab y el checklist de compra de discos',
    nextStepDesc:
      'Suscríbete a la newsletter de PratiGuide usando esta calculadora NAS/RAID como punto de partida: una guía práctica por semana, sin spam.',
    nextStepEmailLabel: 'Tu correo electrónico',
    nextStepPlaceholder: 'tu@ejemplo.com',
    nextStepButton: 'Suscribirme a la newsletter',
    offerCurrency: 'USD',
  },
}

export function NasRaidToolView({
  tool,
  locale,
  isDraftPreview,
  searchParams,
  affiliateProducts,
  affiliateConfig,
}: Props) {
  const copy = uiCopy[locale]
  const ed = EDITORIAL_COPY[locale]
  const base = getSiteUrl()
  const canonicalUrl = `${base}/${locale}/${tool.slug}`
  const parsed = parseRaidQueryParams(locale, searchParams ?? {})
  const faqs = Array.isArray(tool.faq) ? tool.faq.filter((item) => item?.question && item?.answer) : []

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
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: ed.offerCurrency,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PratiGuide', item: `${base}/${locale}` },
        { '@type': 'ListItem', position: 2, name: tool.name, item: canonicalUrl },
      ],
    },
  ]

  if (faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    })
  }

  return (
    <main className="pg-tool-page">
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} type="application/ld+json" />

      {isDraftPreview ? (
        <div className="raid-draft-banner" role="status">
          <div className="site-container raid-draft-banner-inner">
            <span>{ed.draftBanner}</span>
            <a href={`/api/exit-draft?redirect=/${locale}`}>{ed.exitDraft}</a>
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
          <span className="pg-tool-kicker">Homelab / NAS</span>
          <h1>{tool.name}</h1>
          {tool.answer?.directAnswer ? (
            <p className="pg-tool-hero-sub">{tool.answer.directAnswer}</p>
          ) : null}
        </header>

        {tool.intro && typeof tool.intro === 'object' ? (
          <div className="raid-intro-prose prose" style={{ marginBottom: 20 }}>
            <RichText
              data={tool.intro as Parameters<typeof RichText>[0]['data']}
              disableContainer
            />
          </div>
        ) : null}

        <NasRaidCalculatorClient
          locale={locale}
          initialDrives={parsed.drives}
          initialSizeTB={parsed.sizeTB}
          affiliateProducts={affiliateProducts}
          affiliateConfig={affiliateConfig}
        />

        <div className="pg-tool-card" style={{ marginBottom: 24 }}>
          <section className="raid-section" style={{ marginBottom: 28 }}>
            <h2>{ed.howToReadTitle}</h2>
            {ed.howToReadParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </section>

          <section className="raid-section" style={{ marginBottom: 0 }}>
            <h2>{ed.formulaTitle}</h2>
            <p>{ed.formulaIntro}</p>
            <div className="raid-table-scroll">
              <table className="raid-table">
                <thead>
                  <tr>
                    {ed.formulaHeaders.map((header) => (
                      <th key={header} scope="col">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ed.formulaRows.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row">{row[0]}</th>
                      <td className="pg-tool-mono">{row[1]}</td>
                      <td className="pg-tool-mono">{row[2]}</td>
                      <td>{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {faqs.length > 0 ? (
          <section className="raid-section raid-faq-section">
            <h2>{ed.faqTitle}</h2>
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

        <section className="pg-tool-card" style={{ marginBottom: 24 }}>
          <h2 className="pg-tool-card-title" style={{ marginBottom: 10 }}>
            {ed.sourcesTitle}
          </h2>
          <p className="pg-context-copy">{ed.relatedLinksIntro}</p>
          <ul className="raid-links-list">
            {ed.relatedLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
          <ul className="raid-sources-list">
            {ed.sources.map((src) => (
              <li key={src.url}>
                <a href={src.url} rel="noopener noreferrer" target="_blank">
                  {src.title}
                </a>{' '}
                <span>({src.publisher})</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="pg-tool-card" style={{ background: 'var(--pg-tool-teal-tint)', borderColor: '#bfe0d8' }} aria-label={ed.nextStepKicker}>
          <span className="pg-tool-kicker" style={{ background: '#ffffff' }}>{ed.nextStepKicker}</span>
          <h2 style={{ margin: '6px 0 8px', fontSize: '1.3rem', color: 'var(--pg-tool-teal-dark)' }}>{ed.nextStepTitle}</h2>
          <p style={{ margin: '0 0 16px', color: 'var(--pg-tool-teal-dark)' }}>{ed.nextStepDesc}</p>
          <form action="/api/newsletter" method="post" className="raid-newsletter-form">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="source" value="lead-magnet:calculadora-nas-raid" />
            <label htmlFor="raid-newsletter-email" className="sr-only">
              {ed.nextStepEmailLabel}
            </label>
            <input
              id="raid-newsletter-email"
              type="email"
              name="email"
              required
              placeholder={ed.nextStepPlaceholder}
              autoComplete="email"
            />
            <button type="submit" className="pg-btn-teal">
              {ed.nextStepButton}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
