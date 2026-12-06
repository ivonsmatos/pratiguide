import { NextRequest, NextResponse } from 'next/server'
import { isLocale, uiCopy } from '@/lib/site'

const ALLOWED_SUBJECTS = new Set(['correcao', 'pauta', 'duvida', 'lgpd', 'parceria'])

export async function POST(request: NextRequest) {
  const form = await request.formData()
  const localeRaw = String(form.get('locale') ?? 'pt')
  const locale = isLocale(localeRaw) ? localeRaw : 'pt'
  const contactSlug = uiCopy[locale].pages.contact

  const honeypot = String(form.get('website') ?? '').trim()
  if (honeypot) {
    return NextResponse.redirect(new URL(`/${locale}/${contactSlug}?sent=1`, request.url), 303)
  }

  const name = String(form.get('name') ?? '').trim().slice(0, 120)
  const email = String(form.get('email') ?? '').trim().toLowerCase().slice(0, 160)
  const subject = String(form.get('subject') ?? 'duvida').trim()
  const message = String(form.get('message') ?? '').trim().slice(0, 4000)

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || !ALLOWED_SUBJECTS.has(subject)) {
    return NextResponse.redirect(new URL(`/${locale}/${contactSlug}?error=1`, request.url), 303)
  }

  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.CONTACT_TO_EMAIL) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [process.env.CONTACT_TO_EMAIL],
          reply_to: email,
          subject: `[PratiGuide ${subject.toUpperCase()}] ${name}`,
          text: `Locale: ${locale}\nNome: ${name}\nE-mail: ${email}\nAssunto: ${subject}\n\n${message}`,
        }),
      })
    } catch (error) {
      console.error('Contact email delivery error:', error)
    }
  } else {
    console.info('[contact]', JSON.stringify({ date: new Date().toISOString(), locale, name, email, subject, length: message.length }))
  }

  return NextResponse.redirect(new URL(`/${locale}/${contactSlug}?sent=1&subject=${encodeURIComponent(subject)}`, request.url), 303)
}
