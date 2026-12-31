import { NextRequest, NextResponse } from 'next/server'
import { getSiteUrl, isLocale, uiCopy } from '@/lib/site'

function publicRedirect(request: NextRequest, path: string) {
  const fwdHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const fwdProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https'
  const origin = fwdHost && !fwdHost.startsWith('localhost') && !fwdHost.startsWith('127.0.0.1')
    ? `${fwdProto}://${fwdHost}`
    : getSiteUrl()
  return NextResponse.redirect(new URL(path, origin), 303)
}

const ALLOWED_SUBJECTS = new Set(['correcao', 'pauta', 'duvida', 'lgpd', 'parceria'])
const DEFAULT_CONTACT_TO = 'contato@ivonmatos.com.br'
const DEFAULT_EMAIL_FROM = 'PratiGuide <contato@pratiguide.com>'

export async function POST(request: NextRequest) {
  const form = await request.formData()
  const localeRaw = String(form.get('locale') ?? 'pt')
  const locale = isLocale(localeRaw) ? localeRaw : 'pt'
  const contactSlug = uiCopy[locale].pages.contact

  const honeypot = String(form.get('website') ?? '').trim()
  if (honeypot) {
    return publicRedirect(request, `/${locale}/${contactSlug}?sent=1`)
  }

  const name = String(form.get('name') ?? '').trim().slice(0, 120)
  const email = String(form.get('email') ?? '').trim().toLowerCase().slice(0, 160)
  const subject = String(form.get('subject') ?? 'duvida').trim()
  const message = String(form.get('message') ?? '').trim().slice(0, 4000)

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || !ALLOWED_SUBJECTS.has(subject)) {
    return publicRedirect(request, `/${locale}/${contactSlug}?error=1`)
  }

  const contactTo = (process.env.CONTACT_TO_EMAIL || DEFAULT_CONTACT_TO).trim()
  const emailFrom = (process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM).trim()

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [contactTo],
          reply_to: email,
          subject: `[PratiGuide ${subject.toUpperCase()}] ${name}`,
          text: `Locale: ${locale}\nNome: ${name}\nE-mail: ${email}\nAssunto: ${subject}\n\n${message}`,
        }),
      })
      if (!res.ok) {
        console.error('Contact delivery failed:', res.status)
        return publicRedirect(request, `/${locale}/${contactSlug}?error=delivery`)
      }
    } catch {
      console.error('Contact delivery failed: network error')
      return publicRedirect(request, `/${locale}/${contactSlug}?error=delivery`)
    }
  } else {
    console.error('Contact delivery unavailable: missing email provider configuration')
    return publicRedirect(request, `/${locale}/${contactSlug}?error=delivery`)
  }

  return publicRedirect(request, `/${locale}/${contactSlug}?sent=1&subject=${encodeURIComponent(subject)}`)
}
