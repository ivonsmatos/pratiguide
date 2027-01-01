export const INDEXNOW_KEY = '6ecf05641433fb1d5a1c18bcd31e504e'
export const INDEXNOW_HOST = 'pratiguide.com'
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'

export type IndexNowResult = {
  submitted: number
  status: number
  ok: boolean
  error?: string
}

export async function notifyIndexNow(
  urls: string[],
  options?: { force?: boolean },
): Promise<IndexNowResult> {
  const cleanUrls = Array.from(
    new Set(
      urls
        .map((u) => u.trim())
        .filter((u) => u.startsWith(`https://${INDEXNOW_HOST}/`)),
    ),
  )

  if (!cleanUrls.length) {
    return { submitted: 0, status: 0, ok: true }
  }

  if (!options?.force && process.env.NODE_ENV !== 'production') {
    return { submitted: 0, status: 0, ok: true }
  }

  let lastStatus = 200
  let totalSubmitted = 0

  for (let i = 0; i < cleanUrls.length; i += 10000) {
    const batch = cleanUrls.slice(i, i + 10000)
    try {
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: INDEXNOW_HOST,
          key: INDEXNOW_KEY,
          keyLocation: INDEXNOW_KEY_LOCATION,
          urlList: batch,
        }),
      })
      lastStatus = res.status
      if (!res.ok) {
        const body = await res.text().catch(() => '')
        return {
          submitted: totalSubmitted,
          status: res.status,
          ok: false,
          error: body.slice(0, 300),
        }
      }
      totalSubmitted += batch.length
    } catch (err) {
      return {
        submitted: totalSubmitted,
        status: 0,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }

  return { submitted: totalSubmitted, status: lastStatus, ok: true }
}
