import configPromise from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { getAliexpressPublicStatus, readAliexpressTokens, isAccessTokenExpired } from '@/lib/aliexpressApi'

/**
 * Secret-free AliExpress integration status for the admin panel (admin/editor only).
 * Returns booleans (hasAppKey, hasAccessToken, ...) — NEVER the secrets/tokens themselves.
 */
function isAuthorizedAdmin(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  const role = (user as { role?: string }).role
  return role === 'admin' || role === 'editor'
}

export async function GET(request: Request) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isAuthorizedAdmin(user)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const base = getAliexpressPublicStatus()
  // Reflect the persisted token store (booleans only; never the token value).
  const stored = await readAliexpressTokens()
  return NextResponse.json({
    ...base,
    hasStoredAccessToken: Boolean(stored?.accessToken),
    hasStoredRefreshToken: Boolean(stored?.refreshToken),
    storedTokenExpired: stored?.accessToken ? isAccessTokenExpired(stored) : null,
    storedTokenExpiresAt: stored?.expiresAt ?? null,
  })
}
