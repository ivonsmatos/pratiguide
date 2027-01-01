import type { CollectionAfterChangeHook } from 'payload'
import { INDEXNOW_HOST, notifyIndexNow } from '../lib/indexnow.ts'

export const notifyIndexNowHook: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (req.context?.skipIndexNow) return doc
  if (doc?._status !== 'published' || doc?.seo?.noIndex) return doc
  if (process.env.NODE_ENV !== 'production') return doc

  try {
    // Read actual localized slugs in the current transaction, without fallback.
    // Publishing changes the shared status, so notify every available edition.
    const localized = await req.payload.findByID({
      collection: 'articles',
      id: doc.id,
      locale: 'all',
      fallbackLocale: false,
      depth: 0,
      req,
    })
    const slugs = localized.slug as unknown as Record<string, string | undefined> | undefined
    const titles = localized.title as unknown as Record<string, string | undefined> | undefined
    const statuses = localized.translationStatus as Record<string, string> | undefined
    const urls = (['pt', 'en', 'es'] as const).flatMap((locale) => {
      if (localized.localOnly === true) {
        if (localized.originLocale !== locale) return []
      } else if (locale !== 'pt' && statuses?.[locale] !== 'published') {
        return []
      }
      const slug = slugs?.[locale]?.trim()
      if (!slug || !titles?.[locale]?.trim()) return []
      return [`https://${INDEXNOW_HOST}/${locale}/${slug}`]
    })

    const result = await notifyIndexNow(urls)
    if (!result.ok) {
      console.warn('[indexnow] failed to notify:', { articleId: doc.id, ...result })
    }
  } catch (err) {
    console.warn('[indexnow] failed to notify:', doc.id, err)
  }

  return doc
}
