import type { Payload } from 'payload'
import { isArticleAvailable } from './contentAvailability.ts'

export async function getContentAlternates(
  payload: Pick<Payload, 'findByID' | 'count'>,
  collection: 'articles' | 'pages' | 'tools' | 'categories',
  id: number | string,
): Promise<Record<string, string>> {
  const alternates: Record<string, string> = {}
  const locales = ['pt', 'en', 'es'] as const
  const documents = await Promise.all(locales.map((locale) => payload.findByID({
    collection, id, locale, fallbackLocale: false, depth: 0,
    select: collection === 'articles'
      ? { slug: true, title: true, _status: true, localOnly: true, originLocale: true, seo: { noIndex: true } }
      : collection === 'categories'
        ? { slug: true, name: true }
        : collection === 'tools'
          ? { slug: true, name: true, _status: true, seo: { noIndex: true } }
          : { slug: true, title: true, _status: true, seo: { noIndex: true } },
  })))
  for (const [index, locale] of locales.entries()) {
    const doc = documents[index]
    if (!doc?.slug) continue
    if ('_status' in doc && doc._status !== 'published') continue
    if ('seo' in doc && doc.seo?.noIndex) continue
    if (collection === 'articles' && !isArticleAvailable(doc, locale)) continue
    if (collection === 'categories') {
      const articles = await payload.count({
        collection: 'articles', locale, where: { and: [
          { category: { equals: id } }, { _status: { equals: 'published' } },
          { title: { exists: true } }, { slug: { exists: true } },
          { or: [{ localOnly: { not_equals: true } }, { originLocale: { equals: locale } }] },
        ] },
      })
      if (articles.totalDocs === 0) continue
    }
    alternates[locale] = `/${locale}/${doc.slug}`
  }
  if (alternates.pt) alternates['x-default'] = alternates.pt
  return alternates
}
