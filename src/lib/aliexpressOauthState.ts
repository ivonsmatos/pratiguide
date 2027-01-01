import crypto from 'node:crypto'

/**
 * Stateless, signed CSRF state for the AliExpress OAuth flow.
 *
 * state = base64url(payload).base64url(hmacSHA256(payload, secret))
 * payload = { n: nonce, t: issuedAtMs }
 *
 * The same `state` is also written as an httpOnly cookie when the flow starts; the
 * callback must receive a matching state in BOTH the query and the cookie (double-submit)
 * AND the signature must verify AND it must not be expired. This gives CSRF protection,
 * expiry, and effective single-use (the cookie is cleared on callback) without server storage.
 */

const STATE_TTL_MS = 10 * 60 * 1000 // 10 minutes to complete authorization
export const ALIEXPRESS_STATE_COOKIE = 'pg_aliexpress_oauth_state'

function b64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function stateSecret(): string {
  // Reuse an existing server secret; never a NEXT_PUBLIC value.
  return (
    process.env.PAYLOAD_SECRET?.trim() ||
    process.env.ALIEXPRESS_APP_SECRET?.trim() ||
    'pratiguide-fallback-state-secret'
  )
}

export function createOauthState(): string {
  const payload = JSON.stringify({ n: crypto.randomBytes(16).toString('hex'), t: Date.now() })
  const payloadB64 = b64url(Buffer.from(payload, 'utf8'))
  const sig = b64url(crypto.createHmac('sha256', stateSecret()).update(payloadB64).digest())
  return `${payloadB64}.${sig}`
}

export function verifyOauthState(state: string | null | undefined, cookieState: string | null | undefined): boolean {
  if (!state || !cookieState) return false
  // Double-submit: query state must equal cookie state (timing-safe).
  const a = Buffer.from(state)
  const b = Buffer.from(cookieState)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false

  const parts = state.split('.')
  if (parts.length !== 2) return false
  const [payloadB64, sig] = parts
  const expectedSig = b64url(crypto.createHmac('sha256', stateSecret()).update(payloadB64).digest())
  const sigA = Buffer.from(sig)
  const sigB = Buffer.from(expectedSig)
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) return false

  try {
    const payload = JSON.parse(Buffer.from(payloadB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))
    if (typeof payload.t !== 'number') return false
    if (Date.now() - payload.t > STATE_TTL_MS) return false
    return true
  } catch {
    return false
  }
}
