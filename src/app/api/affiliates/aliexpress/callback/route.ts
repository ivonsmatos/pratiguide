import { NextResponse } from 'next/server'
import { getAliexpressServerConfig, exchangeCodeForToken, persistAliexpressTokens } from '@/lib/aliexpressApi'
import { ALIEXPRESS_STATE_COOKIE, verifyOauthState } from '@/lib/aliexpressOauthState'

/**
 * AliExpress Affiliates OAuth callback.
 * Public URL: https://pratiguide.com/api/affiliates/aliexpress/callback
 *
 * Security:
 * - CSRF via signed double-submit `state` (query must match httpOnly cookie + valid signature + not expired).
 * - Authorization errors surfaced without leaking details.
 * - Token exchange only when API is enabled with real credentials (else documented no-op).
 * - Tokens/codes NEVER logged or returned to the browser.
 * - Redirects only to a fixed internal admin path (no open redirect).
 */

const ADMIN_REDIRECT = '/admin/collections/affiliate-products?aliexpress_oauth='

function redirectToAdmin(request: Request, status: string) {
  const origin = new URL(request.url).origin
  const res = NextResponse.redirect(`${origin}${ADMIN_REDIRECT}${encodeURIComponent(status)}`, 303)
  // Clear the one-time state cookie regardless of outcome.
  res.cookies.set(ALIEXPRESS_STATE_COOKIE, '', { path: '/', maxAge: 0 })
  return res
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const oauthError = url.searchParams.get('error')

  // User denied / provider error
  if (oauthError) {
    return redirectToAdmin(request, 'denied')
  }

  // CSRF: validate state against the httpOnly cookie (double-submit + signature + expiry)
  const cookieState = request.headers
    .get('cookie')
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${ALIEXPRESS_STATE_COOKIE}=`))
    ?.slice(ALIEXPRESS_STATE_COOKIE.length + 1)

  if (!verifyOauthState(state, cookieState ? decodeURIComponent(cookieState) : null)) {
    return redirectToAdmin(request, 'invalid_state')
  }

  if (!code) {
    return redirectToAdmin(request, 'missing_code')
  }

  const cfg = getAliexpressServerConfig()

  // While the API is disabled / credentials absent, we validated the callback wiring
  // but do NOT perform a real token exchange. Documented, intentional no-op.
  if (!cfg.apiEnabled || !cfg.appKey || !cfg.appSecret) {
    return redirectToAdmin(request, 'received_api_disabled')
  }

  const result = await exchangeCodeForToken(code, cfg)
  if (!result.ok) {
    // Never log the code or tokens.
    return redirectToAdmin(request, 'token_exchange_failed')
  }

  // Persist tokens in the restricted server-only store (never logged or returned).
  try {
    await persistAliexpressTokens({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresAt: result.expiresIn ? Date.now() + result.expiresIn * 1000 : undefined,
    })
  } catch {
    return redirectToAdmin(request, 'token_store_failed')
  }
  return redirectToAdmin(request, 'authorized')
}
