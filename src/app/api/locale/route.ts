import { NextRequest, NextResponse } from 'next/server'
import { isLocale } from '@/lib/site'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const targetLocale = searchParams.get('locale') ?? 'pt'
  const safeLocale = isLocale(targetLocale) ? targetLocale : 'pt'
  const rawRedirect = searchParams.get('redirect') ?? `/${safeLocale}`
  const safePath = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : `/${safeLocale}`

  const response = NextResponse.redirect(new URL(safePath, request.url), 302)
  response.cookies.set('locale', safeLocale, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })
  return response
}
