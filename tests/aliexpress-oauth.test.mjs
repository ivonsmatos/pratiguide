import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ALIEXPRESS_OAUTH_AUTHORIZE_URL,
  ALIEXPRESS_REST_GATEWAY,
  ALIEXPRESS_TOKEN_CREATE_PATH,
  buildAuthorizationUrl,
  buildSystemParams,
  exchangeCodeForToken,
  getAliexpressPublicStatus,
  signRequest,
} from '../src/lib/aliexpressApi.ts'
import { createOauthState, verifyOauthState } from '../src/lib/aliexpressOauthState.ts'

test('Authorize URL uses the official endpoint with client_id, redirect_uri and state', () => {
  const url = buildAuthorizationUrl({ appKey: 'AK123', callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback', state: 'abc' })
  assert.ok(url.startsWith(ALIEXPRESS_OAUTH_AUTHORIZE_URL))
  const u = new URL(url)
  assert.equal(u.searchParams.get('response_type'), 'code')
  assert.equal(u.searchParams.get('client_id'), 'AK123')
  assert.equal(u.searchParams.get('redirect_uri'), 'https://pratiguide.com/api/affiliates/aliexpress/callback')
  assert.equal(u.searchParams.get('state'), 'abc')
})

test('Official signature matches taobao-sdk: md5(secret+sorted(kv)+secret), uppercase hex, order-independent', () => {
  const secret = 'TESTSECRET123456'
  const s1 = signRequest(ALIEXPRESS_TOKEN_CREATE_PATH, { b: '2', a: '1' }, secret)
  const s2 = signRequest(ALIEXPRESS_TOKEN_CREATE_PATH, { a: '1', b: '2' }, secret)
  assert.equal(s1, s2) // order-independent (sorted)
  assert.match(s1, /^[0-9A-F]{32}$/) // md5 = 32 hex chars, uppercase
  assert.notEqual(s1, signRequest(ALIEXPRESS_TOKEN_CREATE_PATH, { a: '1', b: '2' }, 'OTHER'))
  // Known-answer vector verified byte-for-byte against the official SDK sign()
  const known = signRequest('/rest', {
    app_key: '000000', format: 'json', method: 'aliexpress.affiliate.category.get',
    partner_id: 'taobao-sdk-python-20200924', sign_method: 'md5', timestamp: '1700000000000', v: '2.0',
  }, 'TESTSECRET123456')
  assert.equal(known, '0E24DAEEED692DBAB2C83C690370AE27')
})

test('System params match the official SDK set (md5, partner_id, v, format, timestamp)', () => {
  const p = buildSystemParams('AK123', { code: 'xyz' })
  assert.equal(p.app_key, 'AK123')
  assert.equal(p.sign_method, 'md5')
  assert.equal(p.format, 'json')
  assert.equal(p.v, '2.0')
  assert.equal(p.partner_id, 'taobao-sdk-python-20200924')
  assert.equal(p.code, 'xyz')
  assert.ok(Number(p.timestamp) > 0)
})

test('CSRF state: valid round-trip verifies; tampering or mismatch fails', () => {
  const state = createOauthState()
  // valid: query state == cookie state, signature ok, not expired
  assert.equal(verifyOauthState(state, state), true)
  // cookie missing
  assert.equal(verifyOauthState(state, null), false)
  // mismatch between query and cookie (CSRF)
  const other = createOauthState()
  assert.equal(verifyOauthState(state, other), false)
  // tampered payload
  const [p, sig] = state.split('.')
  const tampered = `${p}x.${sig}`
  assert.equal(verifyOauthState(tampered, tampered), false)
})

test('Token exchange is guarded: no network call when API disabled or credentials missing', async () => {
  const disabled = await exchangeCodeForToken('CODE', {
    affiliateEnabled: true, apiEnabled: false, trackingId: 'default',
    callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback',
  })
  assert.equal(disabled.ok, false)
  assert.equal(disabled.error, 'api_disabled')

  const noCreds = await exchangeCodeForToken('CODE', {
    affiliateEnabled: true, apiEnabled: true, trackingId: 'default',
    callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback',
  })
  assert.equal(noCreds.ok, false)
  assert.equal(noCreds.error, 'missing_credentials')
})

test('Public status never leaks secrets and reflects disabled state', () => {
  const status = getAliexpressPublicStatus({
    affiliateEnabled: true, apiEnabled: false, trackingId: 'default',
    appKey: 'AK', appSecret: 'SECRET', accessToken: 'TOKEN',
    callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback',
  })
  // only booleans, no secret values
  assert.equal(status.hasAppKey, true)
  assert.equal(status.hasAppSecret, true)
  assert.equal(status.hasAccessToken, true)
  assert.equal(status.authorizationState, 'api_disabled')
  assert.equal(JSON.stringify(status).includes('SECRET'), false)
  assert.equal(JSON.stringify(status).includes('TOKEN'), false)
})

test('Token gateway constant points to the official REST gateway', () => {
  assert.equal(ALIEXPRESS_REST_GATEWAY, 'https://api-sg.aliexpress.com/rest')
})

test('Standard API methods map to the official affiliate method names', async () => {
  const { ALIEXPRESS_STANDARD_METHODS } = await import('../src/lib/aliexpressApi.ts')
  assert.equal(ALIEXPRESS_STANDARD_METHODS.productQuery, 'aliexpress.affiliate.product.query')
  assert.equal(ALIEXPRESS_STANDARD_METHODS.productDetail, 'aliexpress.affiliate.productdetail.get')
  assert.equal(ALIEXPRESS_STANDARD_METHODS.linkGenerate, 'aliexpress.affiliate.link.generate')
  assert.equal(ALIEXPRESS_STANDARD_METHODS.categoryGet, 'aliexpress.affiliate.category.get')
})

test('API error envelope is detected even on HTTP 200 (IncompleteSignature etc.)', async () => {
  const { detectAliexpressApiError } = await import('../src/lib/aliexpressApi.ts')
  assert.equal(detectAliexpressApiError({ error_response: { code: 'IncompleteSignature', msg: 'x' } }), 'IncompleteSignature')
  assert.equal(detectAliexpressApiError({ aliexpress_affiliate_category_get_response: { resp_result: { resp_code: 200 } } }), null)
  assert.equal(detectAliexpressApiError({ code: '15', sub_code: 'isv.x' }), '15')
  assert.equal(detectAliexpressApiError({ code: '0' }), null)
})

test('OAuth signature includes the API path (distinct from commercial /sync scheme)', async () => {
  const { signOAuthRequest, signRequest } = await import('../src/lib/aliexpressApi.ts')
  const p = { app_key: '1', timestamp: '2', code: 'c' }
  const oauth = signOAuthRequest('/auth/token/create', p, 'SECRET')
  const commercial = signRequest('/sync', p, 'SECRET')
  assert.match(oauth, /^[0-9A-F]+$/)
  assert.notEqual(oauth, commercial) // path-prefixed HMAC-SHA256 vs md5-wrapped differ
})

test('Token expiry helper flags missing/near-expiry tokens', async () => {
  const { isAccessTokenExpired } = await import('../src/lib/aliexpressApi.ts')
  assert.equal(isAccessTokenExpired(null), true)
  assert.equal(isAccessTokenExpired({ accessToken: '' }), true)
  assert.equal(isAccessTokenExpired({ accessToken: 'x' }), false) // no expiry known
  assert.equal(isAccessTokenExpired({ accessToken: 'x', expiresAt: Date.now() + 5_000 }), true) // within skew
  assert.equal(isAccessTokenExpired({ accessToken: 'x', expiresAt: Date.now() + 3_600_000 }), false)
})

test('REGRESSION #7: empty or invalid commercial body is rejected even on HTTP 200', async () => {
  const { isValidCommercialResponse } = await import('../src/lib/aliexpressApi.ts')
  assert.equal(isValidCommercialResponse(null), false)
  assert.equal(isValidCommercialResponse({}), false)
  assert.equal(isValidCommercialResponse('x'), false)
  assert.equal(isValidCommercialResponse({ aliexpress_affiliate_category_get_response: { resp_result: {} } }), true)
  assert.equal(isValidCommercialResponse({ resp_result: { resp_code: 200 } }), true)
  assert.equal(isValidCommercialResponse({ unexpected: 1 }), false)
})

test('PARITY: signOAuthRequest reproduces the official doc-120692 HMAC-SHA256 algorithm (known-answer vector)', async () => {
  const { signOAuthRequest } = await import('../src/lib/aliexpressApi.ts')
  // Algorithm (Alibaba doc article 120692): base = apiName + sorted(key+value...),
  // HMAC-SHA256 with App Secret, uppercase hex. Fictitious credentials.
  const params = {
    app_key: '570616',
    method: 'aliexpress.affiliate.category.get',
    sign_method: 'sha256',
    timestamp: '1700000000000',
  }
  // Known-answer vector computed from the official algorithm (apiName = method for /sync).
  const KNOWN = 'BC950FFF5A66535B80D444F59BFBD4E6F70376A16997F3BC2B5D430DCBA0F352'
  assert.equal(signOAuthRequest('aliexpress.affiliate.category.get', params, 'TESTSECRET123456'), KNOWN)
})

test('REGRESSION #4: OAuth signature uses sha256 and differs from the md5 /sync scheme', async () => {
  const { signOAuthRequest, signRequest } = await import('../src/lib/aliexpressApi.ts')
  const p = { app_key: '570616', sign_method: 'sha256', timestamp: '1700000000000', code: 'abc' }
  const oauth = signOAuthRequest('/auth/token/create', p, 'SECRET')
  // HMAC-SHA256 hex is 64 chars; md5 wrapped is 32 chars -> confirms sha256 path
  assert.equal(oauth.length, 64)
  assert.notEqual(oauth, signRequest('/sync', p, 'SECRET'))
})

test('REGRESSION #5: resolveEffectiveAccessToken falls back to env when no store, guarded', async () => {
  const { resolveEffectiveAccessToken } = await import('../src/lib/aliexpressApi.ts')
  // No store file in CI -> returns the env token from cfg
  const token = await resolveEffectiveAccessToken({
    affiliateEnabled: true, apiEnabled: true, trackingId: 'default',
    appKey: '570616', appSecret: 's', accessToken: 'ENVTOKEN',
    callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback',
  })
  assert.equal(token, 'ENVTOKEN')
})

test('refresh guarded: no network unless enabled + credentials + refresh token', async () => {
  const { refreshAliexpressToken } = await import('../src/lib/aliexpressApi.ts')
  const r1 = await refreshAliexpressToken({ affiliateEnabled: true, apiEnabled: false, trackingId: 'default', callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback' })
  assert.equal(r1.ok, false)
  assert.equal(r1.error, 'api_disabled')
  const r2 = await refreshAliexpressToken({ affiliateEnabled: true, apiEnabled: true, trackingId: 'default', appKey: '570616', appSecret: 's', callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback' })
  assert.equal(r2.ok, false)
  assert.equal(r2.error, 'missing_refresh_token')
})

test('Standard API calls are guarded: no network unless enabled + credentials present', async () => {
  const { callAliexpressMethod, aliexpressProductQuery } = await import('../src/lib/aliexpressApi.ts')
  const disabledCfg = { affiliateEnabled: true, apiEnabled: false, trackingId: 'default', callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback' }
  const r1 = await callAliexpressMethod('aliexpress.affiliate.product.query', {}, disabledCfg)
  assert.equal(r1.ok, false)
  assert.equal(r1.error, 'api_disabled')

  const enabledNoCreds = { affiliateEnabled: true, apiEnabled: true, trackingId: 'default', appKey: '570616', callbackUrl: 'https://pratiguide.com/api/affiliates/aliexpress/callback' }
  const r2 = await aliexpressProductQuery({ keywords: 'nas' }, enabledNoCreds)
  assert.equal(r2.ok, false)
  assert.equal(r2.error, 'missing_credentials')
})
