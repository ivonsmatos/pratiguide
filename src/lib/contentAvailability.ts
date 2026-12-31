import type { Locale } from './site'

type LocalizedArticle = {
  slug?: string | null
  title?: string | null
  _status?: string | null
  localOnly?: boolean | null
  originLocale?: string | null
}

// Match the public listings: localized fields plus document publication status.
// translationStatus describes the translation job, not the published document.
export function isArticleAvailable(article: LocalizedArticle, locale: Locale): boolean {
  return Boolean(
    article.slug && article.title &&
    (!article._status || article._status === 'published') &&
    (!article.localOnly || (article.originLocale || 'pt') === locale),
  )
}
