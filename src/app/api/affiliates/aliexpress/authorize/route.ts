import configPromise from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { buildAuthorizationUrl, getAliexpressServerConfig } from '@/lib/aliexpressApi'
import { ALIEXPRESS_STATE_COOKIE, createOauthState } from '@/lib/aliexpressOauthState'

/**
 * Starts the AliExpress OAuth authorization (admin-only).
 * Sets a signed, httpOnly, single-use `state` cookie and redirects to the official
 * authorize endpoint. Refuses unless API is enabled with an App Key present.
 */
function isAdminOnly(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  // OAuth authorization is an admin-only sensitive operation (editors are NOT allowed).
  return (user as { role?: string }).role === 'admin'
}

export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isAdminOnly(user)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const cfg = getAliexpressServerConfig()
  if (!cfg.apiEnabled) {
    return NextResponse.json({ error: 'AliExpress API is disabled (ALIEXPRESS_API_ENABLED=false).' }, { status: 409 })
  }
  if (!cfg.appKey) {
    return NextResponse.json({ error: 'Missing ALIEXPRESS_APP_KEY.' }, { status: 409 })
  }

  const state = createOauthState()
  const authorizeUrl = buildAuthorizationUrl({ appKey: cfg.appKey, callbackUrl: cfg.callbackUrl, state })

  const res = NextResponse.redirect(authorizeUrl, 303)
  res.cookies.set(ALIEXPRESS_STATE_COOKIE, state, {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600,
  })
  return res
}
