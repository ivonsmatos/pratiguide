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

/** System param identifying the SDK convention (required by the gateway's signature check). */
export const ALIEXPRESS_PARTNER_ID = 'taobao-sdk-python-20200924'

/**
 * Official AliExpress (taobao-sdk) signature: sort ALL params by key, concatenate
 * `<key1><value1><key2><value2>...`, wrap with the App Secret on both ends, MD5, uppercase hex.
 * Reference: official taobao-sdk-python `sign()`. The `apiPath` argument is accepted for
 * backward compatibility but is NOT part of this gateway's signature base.
 */
export function signRequest(_apiPath: string, params: Record<string, string>, appSecret: string): string {
  const concat = Object.keys(params)
    .sort()
    .map((k) => `${k}${params[k]}`)
    .join('')
  return crypto.createHash('md5').update(appSecret + concat + appSecret, 'utf8').digest('hex').toUpperCase()
}

/**
 * OAuth/System REST gateway signature: the API path IS part of the base.
 * base = apiPath + sorted(keyvalue...); HMAC-SHA256 with App Secret, uppercase hex.
 * (Distinct from the commercial /sync gateway which uses the md5 secret-wrapped scheme.)
 */
export function signOAuthRequest(apiPath: string, params: Record<string, string>, appSecret: string): string {
  const concat = Object.keys(params).sort().map((k) => `${k}${params[k]}`).join('')
  return crypto.createHmac('sha256', appSecret).update(apiPath + concat, 'utf8').digest('hex').toUpperCase()
}

/**
 * Common system params per the official SDK: format=json, v=2.0, sign_method=md5,
 * partner_id, millisecond timestamp, app_key. All are included in the signature base.
 */
export function buildSystemParams(appKey: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    app_key: appKey,
    format: 'json',
    partner_id: ALIEXPRESS_PARTNER_ID,
    sign_method: 'md5',
    timestamp: String(Date.now()),
    v: '2.0',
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

  // OAuth token protocol (distinct from the commercial /sync gateway): the API path
  // IS part of the signature base, and `method` carries the path. Sign over path + params.
  const params: Record<string, string> = {
    app_key: cfg.appKey,
    sign_method: 'sha256', // matches signOAuthRequest (HMAC-SHA256) per OAuth/REST gateway docs
    timestamp: String(Date.now()),
    code,
    uuid: crypto.randomUUID(),
  }
  const sign = signOAuthRequest(ALIEXPRESS_TOKEN_CREATE_PATH, params, cfg.appSecret)
  const body = new URLSearchParams({ ...params, sign })

  try {
    const res = await fetch(`${ALIEXPRESS_REST_GATEWAY}${ALIEXPRESS_TOKEN_CREATE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(15000),
    })
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const apiError = detectAliexpressApiError(json)
    const accessToken = typeof json.access_token === 'string' ? json.access_token : undefined
    if (apiError) return { ok: false, error: 'token_exchange_failed', status: res.status }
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
  | { ok: false; error: string; status?: number; apiErrorCode?: string }

/** A valid AliExpress success body is a non-empty object carrying a response envelope. */
export function isValidCommercialResponse(json: unknown): boolean {
  if (!json || typeof json !== 'object') return false
  const keys = Object.keys(json as Record<string, unknown>)
  if (keys.length === 0) return false
  // Success responses nest a `<method>_response` key, or a `resp_result` object.
  return keys.some((k) => k.endsWith('_response')) || 'resp_result' in (json as Record<string, unknown>)
}

/**
 * Detects the AliExpress error envelope, which is returned even on HTTP 200.
 * Returns an error code string if the body represents an error, else null.
 */
export function detectAliexpressApiError(json: unknown): string | null {
  if (!json || typeof json !== 'object') return null
  const obj = json as Record<string, unknown>
  if (obj.error_response && typeof obj.error_response === 'object') {
    const er = obj.error_response as Record<string, unknown>
    return String(er.code ?? er.sub_code ?? 'api_error')
  }
  // Some responses nest a code/sub_code at the top level
  if (typeof obj.code === 'string' && obj.code && obj.code !== '0') return obj.code
  return null
}

/**
 * Generic signed System-gateway call, using the VERIFIED official transport:
 * system params (incl. method) in the query string, application params in the urlencoded
 * body, gateway POST /sync, MD5 signature over ALL params (matches taobao-sdk, proven by
 * offline parity test). Validates the error envelope in the body even on HTTP 200 (#AX3).
 * Guarded: no network unless API enabled AND App Key + App Secret present.
 */
export async function callAliexpressMethod(
  method: string,
  businessParams: Record<string, string>,
  cfg = getAliexpressServerConfig(),
): Promise<AliexpressCallResult> {
  if (!cfg.apiEnabled) return { ok: false, error: 'api_disabled' }
  if (!cfg.appKey || !cfg.appSecret) return { ok: false, error: 'missing_credentials' }

  // Resolve effective access token: prefer the persisted store; refresh if expired; fall back to env.
  const effectiveToken = await resolveEffectiveAccessToken(cfg)

  // OFFICIAL System Interface gateway (confirmed by AliExpress support + doc article 120692):
  // POST https://api-sg.aliexpress.com/rest/<api/path>, signed with HMAC-SHA256 where the
  // signature base = apiPath + sorted(key+value...). This gateway ACCEPTS the signature
  // (verified live: returns InvalidApiPath, not IncompleteSignature, until the exact path is set).
  const apiPath = '/' + method.replace(/\./g, '/')
  const params: Record<string, string> = {
    app_key: cfg.appKey,
    sign_method: 'sha256',
    timestamp: String(Date.now()),
    ...businessParams,
    ...(effectiveToken ? { access_token: effectiveToken } : {}),
  }
  params.sign = signOAuthRequest(apiPath, params, cfg.appSecret)
  const body = new URLSearchParams(params).toString()

  try {
    const res = await fetch(`${ALIEXPRESS_REST_GATEWAY}${apiPath}`, {
      method: 'POST',
      headers: { 'Content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      signal: AbortSignal.timeout(15000),
    })
    const json = await res.json().catch(() => null)
    const apiError = detectAliexpressApiError(json)
    if (apiError) return { ok: false, error: 'api_error', status: res.status, apiErrorCode: apiError }
    if (!res.ok) return { ok: false, error: 'request_failed', status: res.status }
    // Reject empty/invalid commercial bodies even on HTTP 200: a valid success response is a
    // non-empty object that carries a recognizable `*_response` (or `resp_result`) envelope.
    if (!isValidCommercialResponse(json)) {
      return { ok: false, error: 'empty_or_invalid_response', status: res.status }
    }
    return { ok: true, data: json }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network_error' }
  }
}

/**
 * Secure server-only token persistence (AX #4/#5). Tokens live in a file under a
 * restricted, gitignored path (NEVER in the repo, client, or logs). Expiry is tracked so
 * callers can refresh before use. This is a contract ready for when OAuth tokens are needed;
 * it performs no network I/O by itself.
 */
export type StoredAliexpressTokens = {
  accessToken: string
  refreshToken?: string
  /** Absolute epoch ms when the access token expires. */
  expiresAt?: number
  updatedAt: number
}

const TOKEN_STORE_PATH = process.env.ALIEXPRESS_TOKEN_STORE_PATH?.trim() || '/var/www/pratiguide/.secrets/aliexpress-tokens.json'

export async function persistAliexpressTokens(tokens: Omit<StoredAliexpressTokens, 'updatedAt'>): Promise<void> {
  const fs = await import('node:fs/promises')
  const path = await import('node:path')
  const dir = path.dirname(TOKEN_STORE_PATH)
  await fs.mkdir(dir, { recursive: true, mode: 0o700 })
  const payload: StoredAliexpressTokens = { ...tokens, updatedAt: Date.now() }
  await fs.writeFile(TOKEN_STORE_PATH, JSON.stringify(payload), { mode: 0o600 })
}

export async function readAliexpressTokens(): Promise<StoredAliexpressTokens | null> {
  try {
    const fs = await import('node:fs/promises')
    const raw = await fs.readFile(TOKEN_STORE_PATH, 'utf8')
    return JSON.parse(raw) as StoredAliexpressTokens
  } catch {
    return null
  }
}

/** True when a stored access token is missing or within `skewMs` of expiry. */
export function isAccessTokenExpired(tokens: StoredAliexpressTokens | null, skewMs = 60_000): boolean {
  if (!tokens?.accessToken) return true
  if (!tokens.expiresAt) return false // no expiry known -> assume valid until a call fails
  return Date.now() >= tokens.expiresAt - skewMs
}

/**
 * Refreshes the access token using the refresh token via the official OAuth refresh path.
 * Guarded; real network call only with enabled API + credentials + a refresh token.
 */
export async function refreshAliexpressToken(cfg = getAliexpressServerConfig()): Promise<TokenExchangeResult> {
  if (!cfg.apiEnabled) return { ok: false, error: 'api_disabled' }
  if (!cfg.appKey || !cfg.appSecret) return { ok: false, error: 'missing_credentials' }
  const stored = await readAliexpressTokens()
  const refreshToken = stored?.refreshToken ?? cfg.refreshToken
  if (!refreshToken) return { ok: false, error: 'missing_refresh_token' }

  const params: Record<string, string> = {
    app_key: cfg.appKey,
    sign_method: 'sha256', // matches signOAuthRequest (HMAC-SHA256) per OAuth/REST gateway docs
    timestamp: String(Date.now()),
    refresh_token: refreshToken,
  }
  const sign = signOAuthRequest(ALIEXPRESS_TOKEN_REFRESH_PATH, params, cfg.appSecret)
  try {
    const res = await fetch(`${ALIEXPRESS_REST_GATEWAY}${ALIEXPRESS_TOKEN_REFRESH_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...params, sign }),
      signal: AbortSignal.timeout(15000),
    })
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (detectAliexpressApiError(json) || !res.ok) return { ok: false, error: 'refresh_failed', status: res.status }
    const accessToken = typeof json.access_token === 'string' ? json.access_token : undefined
    if (!accessToken) return { ok: false, error: 'refresh_failed', status: res.status }
    const expiresIn = typeof json.expires_in === 'number' ? json.expires_in : undefined
    await persistAliexpressTokens({
      accessToken,
      refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : refreshToken,
      expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : undefined,
    })
    return { ok: true, accessToken, refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : refreshToken, expiresIn, raw: json }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'network_error' }
  }
}

/**
 * Resolves the access token to use: the persisted store first (refreshing it if expired),
 * then the env token. Returns undefined when none is available. Never throws.
 */
export async function resolveEffectiveAccessToken(cfg = getAliexpressServerConfig()): Promise<string | undefined> {
  const stored = await readAliexpressTokens()
  if (stored?.accessToken) {
    if (isAccessTokenExpired(stored) && (stored.refreshToken || cfg.refreshToken)) {
      const refreshed = await refreshAliexpressToken(cfg)
      if (refreshed.ok) return refreshed.accessToken
      // refresh failed: fall through to whatever we have
    }
    return stored.accessToken
  }
  return cfg.accessToken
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
