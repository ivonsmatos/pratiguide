import type { Payload } from 'payload'
import type { Locale } from './site'
import { isArticleAvailable } from './contentAvailability.ts'

export async function getLocalizedContentPath(
  payload: Pick<Payload, 'find' | 'findByID'>,
  sourceLocale: Locale,
  targetLocale: Locale,
  segments: string[],
): Promise<string> {
  const fallback = `/${targetLocale}`
  if (!segments.length) return fallback
  const slug = segments.at(-1)!
  if (segments.length === 1 && ['busca', 'categorias', 'glossario', 'ferramentas', 'newsletter'].includes(slug)) {
    return `${fallback}/${slug}`
  }
  if (segments.length === 2 && segments[0] === 'ferramentas') {
    if (['comparador-zigbee', 'checklist-seguranca-homelab'].includes(slug)) return `${fallback}/ferramentas/${slug}`
    if (slug === 'calculadora-nas-raid') return `${fallback}/${targetLocale === 'en' ? 'nas-raid-calculator' : slug}`
  }
  for (const collection of ['articles', 'pages', 'tools', 'categories'] as const) {
    const source = await payload.find({
      collection,
      locale: sourceLocale,
      fallbackLocale: false,
      where: { and: [
        { slug: { equals: slug } },
        ...(collection === 'categories' ? [] : [{ _status: { equals: 'published' } }]),
      ] },
      depth: 0,
      limit: 1,
    })
    if (!source.docs[0]) continue
    const translated = await payload.findByID({
      collection, id: source.docs[0].id, locale: targetLocale,
      fallbackLocale: false, depth: 0,
    })
    if (!translated?.slug) return fallback
    if (collection === 'articles' && !isArticleAvailable(translated, targetLocale)) return fallback
    return `${fallback}/${translated.slug}`
  }
  return fallback
}

export function isSafeLocalPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//') && !/[\\\u0000-\u0020]/.test(path)
}
