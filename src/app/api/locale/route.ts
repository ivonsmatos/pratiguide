import configPromise from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { isLocale } from '@/lib/site'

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

  const sourceSlug = segments.at(-1)
  if (!sourceSlug) return fallback

  const payload = await getPayload({ config: configPromise })
  const sourceArticle = await payload.find({
    collection: 'articles',
    locale: sourceLocale,
    where: {
      and: [{ slug: { equals: sourceSlug } }, { _status: { equals: 'published' } }],
    },
    depth: 0,
    limit: 1,
    select: { slug: true },
  })

  if (sourceArticle.docs[0]) {
    const localizedArticle = await payload
      .findByID({
        collection: 'articles',
        id: sourceArticle.docs[0].id,
        locale: targetLocale,
        depth: 0,
        select: { slug: true },
      })
      .catch(() => null)
    if (localizedArticle?.slug) return `/${targetLocale}/${localizedArticle.slug}`
  }

  // Static and non-article routes use the same path segment in every locale.
  return `/${targetLocale}/${segments.slice(1).join('/')}`
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const targetLocale = searchParams.get('locale') ?? 'pt'
  const safeLocale = isLocale(targetLocale) ? targetLocale : 'pt'
  const rawRedirect = searchParams.get('redirect')
  const safePath =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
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
