import configPromise from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { isLocale } from '@/lib/site'
import { getLocalizedContentPath, isSafeLocalPath } from '@/lib/localizedPath'

async function getLocalizedPath(request: NextRequest, targetLocale: 'pt' | 'en' | 'es') {
  const fallback = `/${targetLocale}`
  const referer = request.headers.get('referer')
  if (!referer) return fallback

  let pathname: string
  try {
    pathname = new URL(referer).pathname
  } catch {
    return fallback
  }

  const segments = pathname.split('/').filter(Boolean)
  const sourceLocale = segments[0]
  if (!isLocale(sourceLocale)) return fallback
  if (sourceLocale === targetLocale) return pathname

  const payload = await getPayload({ config: configPromise })
  return getLocalizedContentPath(payload, sourceLocale, targetLocale, segments.slice(1))
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const targetLocale = searchParams.get('locale') ?? 'pt'
  const safeLocale = isLocale(targetLocale) ? targetLocale : 'pt'
  const rawRedirect = searchParams.get('redirect')
  const safePath =
    rawRedirect && isSafeLocalPath(rawRedirect)
      ? rawRedirect
      : await getLocalizedPath(request, safeLocale)

  // A relative Location keeps the visitor on the public origin even when the
  // application itself receives the request through an internal proxy URL.
  const response = new NextResponse(null, {
    status: 302,
    headers: { Location: safePath },
  })
  response.cookies.set('locale', safeLocale, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })
  return response
}
