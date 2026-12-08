import configPromise from '@payload-config'
import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { getSiteUrl, isLocale } from '@/lib/site'

const DEFAULT_EMAIL_FROM = 'PratiGuide <contato@pratiguide.com>'
const DEFAULT_REPLY_TO = 'contato@ivonmatos.com.br'

export async function POST(request: NextRequest) {
  const form = await request.formData()
  const honeypot = String(form.get('company') ?? '').trim()
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const localeRaw = String(form.get('locale') ?? 'pt')
  const locale = isLocale(localeRaw) ? localeRaw : 'pt'
  const source = String(form.get('source') ?? 'homepage').slice(0, 120)

  if (honeypot) {
    return NextResponse.redirect(new URL(`/${locale}/newsletter?status=check-email`, request.url), 303)
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.redirect(new URL(`/${locale}/newsletter?status=invalid`, request.url), 303)
  }

  const payload = await getPayload({ config: configPromise })
  const existing = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs[0]?.status === 'confirmed') {
    return NextResponse.redirect(new URL(`/${locale}/newsletter?status=already-confirmed`, request.url), 303)
  }

  const confirmationToken = randomUUID()
  const hasEmailProvider = Boolean(process.env.RESEND_API_KEY)
  const initialStatus = hasEmailProvider ? 'pending' : 'confirmed'

  if (existing.docs[0]) {
    await payload.update({
      collection: 'subscribers',
      id: existing.docs[0].id,
      data: {
        locale,
        source,
        status: initialStatus,
        confirmationToken,
        consentAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
  } else {
    await payload.create({
      collection: 'subscribers',
      data: {
        email,
        locale,
        source,
        consentAt: new Date().toISOString(),
        status: initialStatus,
        confirmationToken,
      },
      overrideAccess: true,
    })
  }

  const siteUrl = getSiteUrl()
  const confirmUrl = `${siteUrl}/api/newsletter/confirm?token=${encodeURIComponent(confirmationToken)}`
  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(confirmationToken)}`
  const emailFrom = (process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM).trim()
  const replyTo = (process.env.CONTACT_TO_EMAIL || DEFAULT_REPLY_TO).trim()

  if (hasEmailProvider) {
    try {
      const subject =
        locale === 'en'
          ? 'Confirm your PratiGuide newsletter subscription'
          : locale === 'es'
            ? 'Confirma tu suscripción a la newsletter de PratiGuide'
            : 'Confirme sua inscrição na newsletter do PratiGuide'

      const bodyIntro =
        locale === 'en'
          ? 'Confirm your PratiGuide subscription by clicking the button below:'
          : locale === 'es'
            ? 'Confirma tu suscripción a PratiGuide haciendo clic en el botón de abajo:'
            : 'Confirme sua inscrição na newsletter do PratiGuide clicando no botão abaixo:'

      const ctaLabel =
        locale === 'en'
          ? 'Confirm subscription'
          : locale === 'es'
            ? 'Confirmar suscripción'
            : 'Confirmar inscrição'

      const unsubLabel =
        locale === 'en'
          ? 'Unsubscribe at any time'
          : locale === 'es'
            ? 'Cancelar suscripción en cualquier momento'
            : 'Cancelar inscrição a qualquer momento'

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [email],
          reply_to: replyTo,
          headers: {
            'List-Unsubscribe': `<${unsubscribeUrl}>`,
          },
          subject,
          html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937"><h2 style="color:#102950">PratiGuide</h2><p>${bodyIntro}</p><p style="margin:24px 0"><a href="${confirmUrl}" style="background:#097bed;color:#ffffff;padding:12px 20px;border-radius:4px;text-decoration:none;font-weight:bold">${ctaLabel}</a></p><p style="font-size:13px;color:#6b7280">${confirmUrl}</p><hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/><p style="font-size:12px;color:#6b7280"><a href="${unsubscribeUrl}">${unsubLabel}</a></p></div>`,
        }),
      })
      if (!res.ok) {
        const errBody = await res.text().catch(() => '')
        console.error('Newsletter Resend delivery error:', res.status, errBody)
      }
    } catch (error) {
      console.error('Newsletter email delivery error:', error)
    }
    return NextResponse.redirect(new URL(`/${locale}/newsletter?status=check-email`, request.url), 303)
  }

  console.info(`[newsletter] subscriber confirmed (${locale}) for ${email}; unsubscribe: ${unsubscribeUrl}`)
  return NextResponse.redirect(new URL(`/${locale}/newsletter?status=confirmed`, request.url), 303)
}
