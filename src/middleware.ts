import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

const locales = ['pt', 'en', 'es']
const countryLocale: Record<string, string> = {
  BR: 'pt',
  PT: 'pt',
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  US: 'en',
  GB: 'en',
  CA: 'en',
}

const BOT_PATTERN =
  /bot|crawl|spider|slurp|googlebot|bingbot|gptbot|perplexitybot|claudebot|anthropic-ai|google-extended|applebot|duckduckbot|yandex|baiduspider|facebookexternalhit|twitterbot|linkedinbot|whatsapp/i

function isBot(request: NextRequest): boolean {
  const ua = request.headers.get('user-agent') ?? ''
  return BOT_PATTERN.test(ua)
}

function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const host = forwardedHost || request.headers.get('host')?.split(',')[0]?.trim()
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
  const isLocalHost = !host || /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)

  if (!isLocalHost) {
    const proto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : 'https'
    return `${proto}://${host}`
  }

  if (process.env.NODE_ENV === 'production') {
    return (process.env.NEXT_PUBLIC_SITE_URL || 'https://pratiguide.com').replace(/\/+$/, '')
  }

  return request.nextUrl.origin
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/media') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/ads') ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/llms.txt' ||
    pathname === '/6ecf05641433fb1d5a1c18bcd31e504e.txt' ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico' ||
    locales.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))
  ) {
    const response = NextResponse.next()
    const rawCountry =
      request.headers.get('cf-ipcountry') ?? request.headers.get('x-vercel-ip-country')
    const countryCode = rawCountry?.trim().toUpperCase()
    if (
      countryCode &&
      /^[A-Z]{2}$/.test(countryCode) &&
      countryCode !== 'XX' &&
      countryCode !== 'T1' &&
      request.cookies.get('pg_geo_country')?.value !== countryCode
    ) {
      response.cookies.set('pg_geo_country', countryCode, {
        maxAge: 60 * 60 * 24,
        sameSite: 'lax',
        path: '/',
      })
    }
    return response
  }

  // Bots are never geo-redirected by IP/country
  if (isBot(request)) {
    return NextResponse.next()
  }

  const saved = request.cookies.get('locale')?.value
  const country = request.headers.get('cf-ipcountry') ?? request.headers.get('x-vercel-ip-country')
  const browser = request.headers.get('accept-language')?.split(/[,-]/)[0]?.toLowerCase()
  const locale =
    (saved && locales.includes(saved) && saved) ||
    (country && countryLocale[country]) ||
    (browser && locales.includes(browser) && browser) ||
    'pt'
  const cleanPath = pathname === '/' ? `/${locale}` : `/${locale}${pathname}`
  const targetUrl = new URL(`${cleanPath}${search}`, getPublicOrigin(request))
  const response = NextResponse.redirect(targetUrl, 307)
  response.cookies.set('locale', locale, { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
}
