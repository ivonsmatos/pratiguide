import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortalSidebar } from '@/components/PortalSidebar'
import { formatSeoTitle, getSiteUrl, isLocale, type Locale, uiCopy } from '@/lib/site'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string }>
}

const messages: Record<Locale, Record<string, string>> = {
  pt: {
    'check-email': 'Quase pronto: enviamos um link de confirmação para o seu e-mail. Abra sua caixa de entrada para concluir a inscrição.',
    confirmed: 'Inscrição confirmada. Você passará a receber um guia prático por semana e pode cancelar com um clique em qualquer e-mail.',
    'already-confirmed': 'Este e-mail já está confirmado na newsletter do PratiGuide.',
    unsubscribed: 'Sua inscrição foi cancelada. Você não receberá mais e-mails da newsletter.',
    invalid: 'Informe um endereço de e-mail válido para concluir a inscrição.',
    'invalid-token': 'O link de confirmação ou cancelamento não é válido ou já expirou.',
  },
  en: {
    'check-email': 'Almost done: we sent a confirmation link to your email. Open your inbox to complete double opt-in.',
    confirmed: 'Subscription confirmed. You will receive one practical guide per week, with one-click unsubscribe in every email.',
    'already-confirmed': 'This email is already confirmed on the PratiGuide newsletter.',
    unsubscribed: 'You have been unsubscribed and will no longer receive newsletter emails.',
    invalid: 'Please enter a valid email address.',
    'invalid-token': 'This confirmation or unsubscribe link is invalid or expired.',
  },
  es: {
    'check-email': 'Casi listo: enviamos un enlace de confirmación a tu correo. Revisa tu bandeja de entrada para completar el registro.',
    confirmed: 'Suscripción confirmada. Recibirás una guía práctica por semana con baja en un clic en cada correo.',
    'already-confirmed': 'Este correo ya está confirmado en la newsletter de PratiGuide.',
    unsubscribed: 'Tu suscripción fue cancelada. Ya no recibirás correos de la newsletter.',
    invalid: 'Ingresa una dirección de correo válida.',
    'invalid-token': 'El enlace de confirmación o baja no es válido o expiró.',
  },
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const copy = uiCopy[locale]
  return {
    title: formatSeoTitle(`${copy.newsletter}: ${copy.newsletterTitle}`),
    description: copy.newsletterDesc,
    alternates: {
      canonical: `${getSiteUrl()}/${locale}/newsletter`,
      languages: {
        pt: `${getSiteUrl()}/pt/newsletter`,
        en: `${getSiteUrl()}/en/newsletter`,
        es: `${getSiteUrl()}/es/newsletter`,
        'x-default': `${getSiteUrl()}/pt/newsletter`,
      },
    },
  }
}

export default async function NewsletterPage({ params, searchParams }: Args) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { status } = await searchParams
  const copy = uiCopy[locale]
  const notice = status ? messages[locale][status] : undefined

  return (
    <main className="nxp-inner-page">
      <div className="nxp-page-title">
        <div className="site-container">
          <h1 className="nxp-page-title-heading">{copy.newsletterTitle}</h1>
          <nav className="nxp-breadcrumb" aria-label="Breadcrumb">
            <a href={`/${locale}`}>{copy.home}</a>
            <span>/</span>
            <span className="current">{copy.newsletter}</span>
          </nav>
        </div>
      </div>

      <div className="site-container nxp-article-split">
        <div className="nxp-article-main">
          {notice ? (
            <p className={`callout ${status === 'invalid' || status === 'invalid-token' ? 'callout-warning' : 'callout-tip'}`} style={{ marginBottom: 24 }}>
              {notice}
            </p>
          ) : null}

          <section className="nxp-newsletter-hero">
            <span className="nxp-banner-kicker">{copy.newsletter.toUpperCase()}</span>
            <h2>{copy.newsletterHero}</h2>
            <p>{copy.newsletterSub}</p>
            <p>{copy.newsletterDesc}</p>
            <form action="/api/newsletter" method="post" className="nxp-newsletter-hero-form">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="source" value="newsletter-page" />
              <input type="text" name="company" className="sr-only" tabIndex={-1} autoComplete="off" />
              <label className="sr-only" htmlFor="nl-page-email">
                E-mail
              </label>
              <input
                id="nl-page-email"
                type="email"
                name="email"
                placeholder={copy.newsletterInputPlaceholder}
                required
              />
              <button type="submit">{copy.newsletterSubmit}</button>
            </form>
            <p className="nxp-newsletter-legal">
              Confirmação dupla obrigatória (double opt-in) e cancelamento em um clique. Leia a{' '}
              <a href={`/${locale}/${copy.pages.privacy}`}>{copy.privacy}</a>.
            </p>
          </section>
        </div>

        <PortalSidebar locale={locale} source="newsletter-landing" compact hideNewsletter />
      </div>
    </main>
  )
}
