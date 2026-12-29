import type { CollectionAfterChangeHook } from 'payload'
import { INDEXNOW_HOST, notifyIndexNow } from '../lib/indexnow.ts'

export const notifyIndexNowHook: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (req.context?.skipIndexNow) return doc
  if (doc?._status !== 'published') return doc

  const slug = typeof doc?.slug === 'string' ? doc.slug.trim() : ''
  if (!slug) return doc

  const locale =
    req.locale && ['pt', 'en', 'es'].includes(String(req.locale))
      ? String(req.locale)
      : typeof doc?.originLocale === 'string' && ['pt', 'en', 'es'].includes(doc.originLocale)
        ? doc.originLocale
        : 'pt'

  if (doc?.localOnly && doc?.originLocale && doc.originLocale !== locale) {
    return doc
  }

  const url = `https://${INDEXNOW_HOST}/${locale}/${slug}`
  void notifyIndexNow([url]).catch((err) => {
    console.warn('[indexnow] failed to notify:', url, err)
  })

  return doc
}
