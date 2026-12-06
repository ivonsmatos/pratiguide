type TranslationTerm = {
  term: string
  en?: null | string
  es?: null | string
  doNotTranslate?: boolean
}

const protectedPattern = /(https?:\/\/[^\s]+|[\w./-]+\.[a-z0-9]+|`[^`]+`|[A-Z][A-Z0-9_-]{2,})/g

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

  for (const term of terms) {
    const escaped = term.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const expression = new RegExp(`\\b${escaped}\\b`, 'gi')
    const replacement = term.doNotTranslate ? term.term : locale === 'en' ? term.en : term.es

    if (replacement) {
      protectedText = protectedText.replace(expression, (match) => {
        const token = `__pgt${index++}__`
        tokens.push([token, match.toLowerCase() === term.term.toLowerCase() ? replacement : match])
        return token
      })
    }
  }

  protectedText = protectedText.replace(protectedPattern, (match) => {
    const token = `__pgp${index++}__`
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
    restored = restored.replaceAll(token, value)
  }
  return restored
}

export async function translateText(
  text: string,
  target: 'en' | 'es',
  terms: TranslationTerm[] = [],
): Promise<string> {
  if (!text.trim()) return text

  const protectedInput = protectTerms(text, target, terms)
  const endpoint = process.env.LIBRETRANSLATE_URL ?? 'http://libretranslate:5000'
  const response = await fetch(`${endpoint}/translate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      q: protectedInput.text,
      source: 'pt',
      target,
      format: 'text',
    }),
    signal: AbortSignal.timeout(120_000),
  })

  if (!response.ok) {
    throw new Error(`LibreTranslate failed with HTTP ${response.status}`)
  }

  const result = (await response.json()) as { translatedText?: string }
  if (!result.translatedText?.trim()) {
    throw new Error('LibreTranslate returned an empty translation')
  }

  return restoreTerms(result.translatedText, protectedInput.tokens)
}

export async function translateDeep<T>(
  value: T,
  target: 'en' | 'es',
  terms: TranslationTerm[] = [],
): Promise<T> {
  if (typeof value === 'string') {
    return (await translateText(value, target, terms)) as T
  }

  if (Array.isArray(value)) {
    const translatedArray: unknown[] = []
    for (const item of value) {
      translatedArray.push(await translateDeep(item, target, terms))
    }
    return translatedArray as T
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    // Lexical node: only translate text inside text nodes and recurse into children/root
    if (typeof record.type === 'string' && typeof record.version === 'number') {
      const next: Record<string, unknown> = { ...record }
      if (record.type === 'text' && typeof record.text === 'string') {
        next.text = await translateText(record.text, target, terms)
      }
      if (Array.isArray(record.children)) {
        next.children = await translateDeep(record.children, target, terms)
      }
      return next as T
    }

    const result: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(record)) {
      if (SKIP_KEYS.has(key)) {
        result[key] = child
      } else {
        result[key] = await translateDeep(child, target, terms)
      }
    }
    return result as T
  }

  return value
}
