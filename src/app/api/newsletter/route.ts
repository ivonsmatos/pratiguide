import configPromise from '@payload-config'
import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { getSiteUrl, isLocale } from '@/lib/site'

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

  if (existing.docs[0]) {
    await payload.update({
      collection: 'subscribers',
      id: existing.docs[0].id,
      data: {
        locale,
        source,
        status: 'pending',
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
        status: 'pending',
        confirmationToken,
      },
      overrideAccess: true,
    })
  }

  const siteUrl = getSiteUrl()
  const confirmUrl = `${siteUrl}/api/newsletter/confirm?token=${encodeURIComponent(confirmationToken)}`
  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(confirmationToken)}`

  // Sends via configured email provider (Resend) when RESEND_API_KEY is present, otherwise logs confirmation link safely in server logs
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [email],
          subject:
            locale === 'en'
              ? 'Confirm your PratiGuide newsletter subscription'
              : locale === 'es'
                ? 'Confirma tu suscripción a la newsletter de PratiGuide'
                : 'Confirme sua inscrição na newsletter do PratiGuide',
          html: `<p>Confirme sua inscrição no PratiGuide clicando no link abaixo:</p><p><a href="${confirmUrl}">${confirmUrl}</a></p><p>Para cancelar a qualquer momento: <a href="${unsubscribeUrl}">${unsubscribeUrl}</a></p>`,
        }),
      })
    } catch (error) {
      console.error('Newsletter email delivery error:', error)
    }
  } else {
    console.info(`[newsletter] double opt-in link (${locale}) for ${email}: ${confirmUrl}`)
  }

  return NextResponse.redirect(new URL(`/${locale}/newsletter?status=check-email`, request.url), 303)
}
