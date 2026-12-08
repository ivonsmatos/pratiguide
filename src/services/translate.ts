type TranslationTerm = {
  term: string
  en?: null | string
  es?: null | string
  doNotTranslate?: boolean
}

const protectedPattern = /(https?:\/\/[^\s)]+|`[^`]+`|\b[\w.-]+\.(?:yml|yaml|json|env|conf|cfg|sh|py|ts|tsx|js|mjs|sql|md|pdf|csv|txt)\b|\b[A-Z][A-Z0-9_-]{2,}\b)/g

const SKIP_KEYS = new Set([
  'code',
  'language',
  'url',
  'slug',
  'id',
  'blockType',
  'blockName',
  'type',
  'mode',
  'tag',
  'linkType',
  'direction',
  'format',
  'style',
  'textStyle',
  'detail',
  'indent',
  'version',
  'newTab',
  'relationTo',
  'listType',
  'start',
  'value',
  'fields',
  'ogImage',
  'noIndex',
])

function protectTerms(text: string, locale: 'en' | 'es', terms: TranslationTerm[]) {
  const tokens: Array<[string, string]> = []
  let index = 0
  let protectedText = text

  // Sort longer terms first so multi-word glossary phrases match before single words
  const orderedTerms = [...terms].sort((a, b) => b.term.length - a.term.length)

  for (const term of orderedTerms) {
    if (!term.term || term.term.trim().length < 2) continue
    const escaped = term.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const expression = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'giu')
    const replacement = term.doNotTranslate ? term.term : locale === 'en' ? term.en : term.es

    if (replacement) {
      protectedText = protectedText.replace(expression, () => {
        const token = `XPGT${index++}X`
        tokens.push([token, replacement])
        return token
      })
    }
  }

  protectedText = protectedText.replace(protectedPattern, (match) => {
    if (/^XPGT\d+X$/i.test(match)) return match
    const token = `XPGP${index++}X`
    tokens.push([token, match])
    return token
  })

  return {
    text: protectedText,
    tokens,
  }
}

function restoreTerms(text: string, tokens: Array<[string, string]>) {
  let restored = text
  for (let i = tokens.length - 1; i >= 0; i--) {
    const [token, value] = tokens[i]
    const rx = new RegExp(token, 'gi')
    restored = restored.replace(rx, () => value)
  }
  return restored.replace(/\s*—\s*/g, ': ')
}

async function postTranslateChunk(
  endpoint: string,
  chunk: string[],
  target: 'en' | 'es',
  source: 'pt' | 'en' = 'pt',
): Promise<string[]> {
  let lastError: unknown
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(`${endpoint}/translate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          q: chunk.length === 1 ? chunk[0] : chunk,
          source,
          target,
          format: 'text',
        }),
        signal: AbortSignal.timeout(180_000),
      })

      if (!response.ok) {
        throw new Error(`LibreTranslate failed with HTTP ${response.status}`)
      }

      const result = (await response.json()) as { translatedText?: string | string[] }
      if (chunk.length === 1) {
        const single = Array.isArray(result.translatedText)
          ? result.translatedText[0]
          : result.translatedText
        if (typeof single !== 'string' || !single.trim()) {
          throw new Error('LibreTranslate returned an empty translation')
        }
        return [single]
      }

      if (!Array.isArray(result.translatedText) || result.translatedText.length !== chunk.length) {
        throw new Error('LibreTranslate batch returned mismatched array length')
      }
      return result.translatedText.map((item, idx) =>
        typeof item === 'string' && item.trim() ? item : chunk[idx],
      )
    } catch (error) {
      lastError = error
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500))
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export async function translateBatch(
  texts: string[],
  target: 'en' | 'es',
  terms: TranslationTerm[] = [],
  source: 'pt' | 'en' = 'pt',
  endpointOverride?: string,
): Promise<string[]> {
  if (texts.length === 0) return []
  const endpoint = (endpointOverride ?? process.env.LIBRETRANSLATE_URL ?? 'http://libretranslate:5000').replace(/\/$/, '')

  const outputs = [...texts]
  const pending: Array<{ idx: number; protectedText: string; tokens: Array<[string, string]> }> = []

  for (let i = 0; i < texts.length; i++) {
    const raw = texts[i]
    if (!raw || !raw.trim()) continue
    const leading = raw.match(/^\s*/)?.[0] ?? ''
    const trailing = raw.match(/\s*$/)?.[0] ?? ''
    const core = raw.trim()
    // Skip pure numbers, punctuation, or tokens
    if (!/[\p{L}]/u.test(core)) continue
    const prot = protectTerms(core, target, terms)
    pending.push({
      idx: i,
      protectedText: prot.text,
      tokens: prot.tokens.map(([k, v]) => [k, v]),
    })
    outputs[i] = `${leading}__SLOT__${trailing}`
  }

  const MAX_ITEMS = 16
  const MAX_CHARS = 4500
  const batches: Array<typeof pending> = []
  let cursor = 0

  while (cursor < pending.length) {
    const batch: typeof pending = []
    let chars = 0
    while (
      cursor < pending.length &&
      batch.length < MAX_ITEMS &&
      (batch.length === 0 || chars + pending[cursor].protectedText.length <= MAX_CHARS)
    ) {
      batch.push(pending[cursor])
      chars += pending[cursor].protectedText.length
      cursor++
    }
    batches.push(batch)
  }

  const chunkConcurrency = Math.min(endpointOverride ? 2 : 3, batches.length || 1)
  let nextBatch = 0
  await Promise.all(
    Array.from({ length: chunkConcurrency }, async () => {
      while (nextBatch < batches.length) {
        const batch = batches[nextBatch++]
        const translatedChunk = await postTranslateChunk(
          endpoint,
          batch.map((b) => b.protectedText),
          target,
          source,
        )
        for (let j = 0; j < batch.length; j++) {
          const entry = batch[j]
          const restored = restoreTerms(translatedChunk[j], entry.tokens)
          outputs[entry.idx] = outputs[entry.idx].replace('__SLOT__', () => restored)
        }
      }
    }),
  )

  return outputs
}

export async function translateText(
  text: string,
  target: 'en' | 'es',
  terms: TranslationTerm[] = [],
  source: 'pt' | 'en' = 'pt',
  endpointOverride?: string,
): Promise<string> {
  if (!text.trim()) return text
  const [translated] = await translateBatch([text], target, terms, source, endpointOverride)
  return translated
}

function collectStrings(value: unknown, bucket: string[]): void {
  if (typeof value === 'string') {
    bucket.push(value)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, bucket)
    return
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.type === 'string' && typeof record.version === 'number') {
      if (record.type === 'text' && typeof record.text === 'string') {
        bucket.push(record.text)
      }
      if (Array.isArray(record.children)) {
        collectStrings(record.children, bucket)
      }
      return
    }
    for (const [key, child] of Object.entries(record)) {
      if (!SKIP_KEYS.has(key)) {
        collectStrings(child, bucket)
      }
    }
  }
}

function applyStrings<T>(value: T, translated: string[], cursor: { i: number }): T {
  if (typeof value === 'string') {
    return translated[cursor.i++] as T
  }
  if (Array.isArray(value)) {
    return value.map((item) => applyStrings(item, translated, cursor)) as T
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.type === 'string' && typeof record.version === 'number') {
      const next: Record<string, unknown> = { ...record }
      if (record.type === 'text' && typeof record.text === 'string') {
        next.text = translated[cursor.i++]
      }
      if (Array.isArray(record.children)) {
        next.children = applyStrings(record.children, translated, cursor)
      }
      return next as T
    }
    const result: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(record)) {
      if (SKIP_KEYS.has(key)) {
        result[key] = child
      } else {
        result[key] = applyStrings(child, translated, cursor)
      }
    }
    return result as T
  }
  return value
}

export async function translateDeep<T>(
  value: T,
  target: 'en' | 'es',
  terms: TranslationTerm[] = [],
  source: 'pt' | 'en' = 'pt',
  endpointOverride?: string,
): Promise<T> {
  const bucket: string[] = []
  collectStrings(value, bucket)
  if (bucket.length === 0) return value
  const translated = await translateBatch(bucket, target, terms, source, endpointOverride)
  return applyStrings(value, translated, { i: 0 })
}
