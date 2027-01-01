import crypto from 'node:crypto'

/**
 * AliExpress Affiliates API infrastructure (auth + request signing).
 *
 * Validated against the official AliExpress Open Platform docs:
 * - Authorize: https://api-sg.aliexpress.com/oauth/authorize?response_type=code&force_auth=true&redirect_uri=<cb>&client_id=<appkey>
 * - Token:     System API "/auth/token/create" via the REST gateway https://api-sg.aliexpress.com/rest
 * - Signature: HMAC-SHA256 over sorted params (sign_method=sha256) with the App Secret (server-side only).
 * - Authorization code TTL: 3 minutes, single use.
 *
 * NOTHING here performs a network call unless explicitly invoked AND the API is enabled
 * with real credentials. No fabricated endpoints. Affiliate API — never seller/dropshipping.
 */

export const ALIEXPRESS_OAUTH_AUTHORIZE_URL = 'https://api-sg.aliexpress.com/oauth/authorize'
export const ALIEXPRESS_REST_GATEWAY = 'https://api-sg.aliexpress.com/rest'
export const ALIEXPRESS_TOKEN_CREATE_PATH = '/auth/token/create'
export const ALIEXPRESS_TOKEN_REFRESH_PATH = '/auth/token/refresh'
/** Authorization code validity per official docs. */
export const ALIEXPRESS_CODE_TTL_MS = 3 * 60 * 1000

export type AliexpressServerConfig = {
  affiliateEnabled: boolean
  apiEnabled: boolean
  trackingId: string
  appKey?: string
  appSecret?: string
  accessToken?: string
  refreshToken?: string
  callbackUrl: string
}

function boolEnv(value: string | undefined, dflt: boolean): boolean {
  if (value === undefined || value.trim() === '') return dflt
  const v = value.trim().toLowerCase()
  return v === 'true' || v === '1' || v === 'yes'
}

/** Server-only config. NEVER expose appSecret/tokens to the client. */
export function getAliexpressServerConfig(): AliexpressServerConfig {
  return {
    affiliateEnabled: boolEnv(process.env.ALIEXPRESS_AFFILIATE_ENABLED, true),
    apiEnabled: boolEnv(process.env.ALIEXPRESS_API_ENABLED, false),
    trackingId: process.env.ALIEXPRESS_TRACKING_ID?.trim() || 'default',
    appKey: process.env.ALIEXPRESS_APP_KEY?.trim() || undefined,
    appSecret: process.env.ALIEXPRESS_APP_SECRET?.trim() || undefined,
    accessToken: process.env.ALIEXPRESS_ACCESS_TOKEN?.trim() || undefined,
    refreshToken: process.env.ALIEXPRESS_REFRESH_TOKEN?.trim() || undefined,
    callbackUrl:
      process.env.ALIEXPRESS_CALLBACK_URL?.trim() ||
      'https://pratiguide.com/api/affiliates/aliexpress/callback',
  }
}

/** Safe, secret-free status for the admin UI. */
export type AliexpressPublicStatus = {
  affiliateEnabled: boolean
  apiEnabled: boolean
  trackingId: string
  hasAppKey: boolean
  hasAppSecret: boolean
  hasAccessToken: boolean
  hasRefreshToken: boolean
  callbackUrl: string
  authorizationState: 'api_disabled' | 'missing_credentials' | 'authorized' | 'not_authorized'
}

export function getAliexpressPublicStatus(cfg = getAliexpressServerConfig()): AliexpressPublicStatus {
  let authorizationState: AliexpressPublicStatus['authorizationState']
  if (!cfg.apiEnabled) authorizationState = 'api_disabled'
  else if (!cfg.appKey || !cfg.appSecret) authorizationState = 'missing_credentials'
  else if (cfg.accessToken) authorizationState = 'authorized'
  else authorizationState = 'not_authorized'

  return {
    affiliateEnabled: cfg.affiliateEnabled,
    apiEnabled: cfg.apiEnabled,
    trackingId: cfg.trackingId,
    hasAppKey: Boolean(cfg.appKey),
    hasAppSecret: Boolean(cfg.appSecret),
    hasAccessToken: Boolean(cfg.accessToken),
    hasRefreshToken: Boolean(cfg.refreshToken),
    callbackUrl: cfg.callbackUrl,
    authorizationState,
  }
}

/**
 * Builds the official authorization URL. `state` is caller-supplied for CSRF protection.
 * redirect_uri MUST equal the app's registered callback URL.
 */
export function buildAuthorizationUrl(params: {
  appKey: string
  callbackUrl: string
  state: string
}): string {
  const u = new URL(ALIEXPRESS_OAUTH_AUTHORIZE_URL)
  u.searchParams.set('response_type', 'code')
  u.searchParams.set('force_auth', 'true')
  u.searchParams.set('client_id', params.appKey)
  u.searchParams.set('redirect_uri', params.callbackUrl)
  u.searchParams.set('state', params.state)
  return u.toString()
}

/**
 * HMAC-SHA256 signature per the REST gateway spec: sort params by key, concatenate
 * `<apiPath><key1><value1>...`, HMAC-SHA256 with the App Secret, hex uppercase.
 */
export function signRequest(apiPath: string, params: Record<string, string>, appSecret: string): string {
  const sortedKeys = Object.keys(params).sort()
  let base = apiPath
  for (const k of sortedKeys) base += k + params[k]
  return crypto.createHmac('sha256', appSecret).update(base, 'utf8').digest('hex').toUpperCase()
}

/** Common system params for a signed REST call (timestamp, sign_method, app_key). */
export function buildSystemParams(appKey: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    app_key: appKey,
    sign_method: 'sha256',
    timestamp: String(Date.now()),
    ...extra,
  }
}

export type TokenExchangeResult =
  | { ok: true; accessToken: string; refreshToken?: string; expiresIn?: number; raw: unknown }
  | { ok: false; error: string; status?: number }

/**
 * Exchanges an authorization code for tokens via the official System API.
 * Guarded: refuses to run unless the API is enabled and App Key/Secret exist.
 * Performs a REAL network call only when invoked with valid credentials.
 */
export async function exchangeCodeForToken(
  code: string,
  cfg = getAliexpressServerConfig(),
): Promise<TokenExchangeResult> {
  if (!cfg.apiEnabled) return { ok: false, error: 'api_disabled' }
  if (!cfg.appKey || !cfg.appSecret) return { ok: false, error: 'missing_credentials' }

  const params = buildSystemParams(cfg.appKey, { code, uuid: crypto.randomUUID() })
  const sign = signRequest(ALIEXPRESS_TOKEN_CREATE_PATH, params, cfg.appSecret)
  const body = new URLSearchParams({ ...params, sign })

  try {
    const res = await fetch(`${ALIEXPRESS_REST_GATEWAY}${ALIEXPRESS_TOKEN_CREATE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(15000),
    })
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const accessToken = typeof json.access_token === 'string' ? json.access_token : undefined
    if (!res.ok || !accessToken) {
      return { ok: false, error: 'token_exchange_failed', status: res.status }
    }
    return {
      ok: true,
      accessToken,
      refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : undefined,
      expiresIn: typeof json.expires_in === 'number' ? json.expires_in : undefined,
      raw: json,
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network_error' }
  }
}

/**
 * Standard API for Publishers — affiliate methods (System Tool + Standard both Active).
 * Validated as belonging to the Affiliate category (never seller/dropshipping):
 * - aliexpress.affiliate.product.query     (product search)
 * - aliexpress.affiliate.productdetail.get (product detail)
 * - aliexpress.affiliate.link.generate     (affiliate link generation)
 * - aliexpress.affiliate.category.get      (categories)
 *
 * Auth: most affiliate read/link methods require only App Key + signature; access_token
 * is attached when present (needed for account-scoped methods like orders/commissions).
 */
export const ALIEXPRESS_STANDARD_METHODS = {
  productQuery: 'aliexpress.affiliate.product.query',
  productDetail: 'aliexpress.affiliate.productdetail.get',
  linkGenerate: 'aliexpress.affiliate.link.generate',
  categoryGet: 'aliexpress.affiliate.category.get',
} as const

export type AliexpressCallResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string; status?: number }

/**
 * Generic signed System-gateway call. Guarded: never hits the network unless the API is
 * enabled AND App Key + App Secret are present. Timeout + error handling included.
 * Returns a structured result; callers keep the official-link fallback on failure.
 */
export async function callAliexpressMethod(
  method: string,
  businessParams: Record<string, string>,
  cfg = getAliexpressServerConfig(),
): Promise<AliexpressCallResult> {
  if (!cfg.apiEnabled) return { ok: false, error: 'api_disabled' }
  if (!cfg.appKey || !cfg.appSecret) return { ok: false, error: 'missing_credentials' }

  // System gateway: method is a business param; path for signing is '/sync'.
  const params: Record<string, string> = {
    ...buildSystemParams(cfg.appKey, { method, ...businessParams }),
    ...(cfg.accessToken ? { session: cfg.accessToken } : {}),
  }
  const sign = signRequest('/sync', params, cfg.appSecret)
  const body = new URLSearchParams({ ...params, sign })

  try {
    const res = await fetch(`https://api-sg.aliexpress.com/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(15000),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: 'request_failed', status: res.status }
    return { ok: true, data: json }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network_error' }
  }
}

/** Convenience wrappers (still fully guarded; no call unless enabled + credentials). */
export function aliexpressProductQuery(params: Record<string, string>, cfg = getAliexpressServerConfig()) {
  return callAliexpressMethod(ALIEXPRESS_STANDARD_METHODS.productQuery, { tracking_id: cfg.trackingId, ...params }, cfg)
}
export function aliexpressProductDetail(productIds: string, cfg = getAliexpressServerConfig()) {
  return callAliexpressMethod(ALIEXPRESS_STANDARD_METHODS.productDetail, { product_ids: productIds, tracking_id: cfg.trackingId }, cfg)
}
export function aliexpressLinkGenerate(sourceValues: string, cfg = getAliexpressServerConfig()) {
  return callAliexpressMethod(ALIEXPRESS_STANDARD_METHODS.linkGenerate, { source_values: sourceValues, tracking_id: cfg.trackingId, promotion_link_type: '0' }, cfg)
}
export function aliexpressCategoryGet(cfg = getAliexpressServerConfig()) {
  return callAliexpressMethod(ALIEXPRESS_STANDARD_METHODS.categoryGet, {}, cfg)
}
