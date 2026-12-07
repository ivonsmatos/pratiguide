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

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/media') ||
    pathname.startsWith('/images') ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/llms.txt' ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico' ||
    locales.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))
  ) {
    return NextResponse.next()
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
  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${pathname}`
  const response = NextResponse.redirect(url, 307)
  response.cookies.set('locale', locale, { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
}
