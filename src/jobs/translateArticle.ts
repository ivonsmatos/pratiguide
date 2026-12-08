import type { TaskConfig } from 'payload'
import { translateDeep } from '../services/translate.ts'

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96)
    .replace(/-$/g, '')
}

function clampText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const clean = value.replace(/\s+/g, ' ').trim()
  if (!clean) return undefined
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, maxLen)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice
  return cut.replace(/[\s,.;:!?-]+$/, '').trim()
}

export const translateArticleTask: TaskConfig<'translate-article'> = {
  slug: 'translate-article',
  inputSchema: [
    { name: 'articleId', type: 'text', required: true },
    { name: 'locale', type: 'text', required: true },
  ],
  retries: 3,
  handler: async ({ input, req }) => {
    if (!input) {
      throw new Error('Translation job input is required')
    }

    const articleId = input.articleId
    if (input.locale !== 'en' && input.locale !== 'es') {
      throw new Error(`Unsupported translation locale: ${input.locale}`)
    }
    const locale = input.locale
    const source = await req.payload.findByID({
      collection: 'articles',
      id: articleId,
      locale: 'pt',
      draft: false,
      depth: 0,
    })
    const glossary = await req.payload.find({
      collection: 'glossary',
      limit: 500,
      pagination: false,
      depth: 0,
    })
    const terms = glossary.docs.flatMap((doc) => {
      if (typeof doc.term !== 'string') return []
      return [
        {
          term: doc.term,
          en: typeof doc.en === 'string' ? doc.en : undefined,
          es: typeof doc.es === 'string' ? doc.es : undefined,
          doNotTranslate: doc.doNotTranslate === true,
        },
      ]
    })

    const readStatuses = async () => {
      const fresh = await req.payload.findByID({
        collection: 'articles',
        id: articleId,
        locale: 'pt',
        draft: false,
        depth: 0,
      })
      const raw =
        fresh.translationStatus &&
        typeof fresh.translationStatus === 'object' &&
        !Array.isArray(fresh.translationStatus)
          ? fresh.translationStatus
          : {}
      return { en: 'pending', es: 'pending', ...raw }
    }

    try {
      const translatedPayload = await translateDeep(
        {
          title: String(source.title ?? ''),
          excerpt: String(source.excerpt ?? ''),
          content: source.content,
          seo: source.seo,
          answer: source.answer,
        },
        locale,
        terms,
      )

      const title = String(translatedPayload.title ?? '').trim()
      const excerpt = String(translatedPayload.excerpt ?? '').trim()
      const content = translatedPayload.content
      const seo = translatedPayload.seo
        ? {
            ...translatedPayload.seo,
            metaTitle: clampText(translatedPayload.seo.metaTitle ?? title, 60),
            metaDescription: clampText(translatedPayload.seo.metaDescription ?? excerpt, 160),
          }
        : undefined
      const sourceTakeaways = Array.isArray(source.answer?.keyTakeaways)
        ? source.answer.keyTakeaways
        : []
      const translatedTakeaways = Array.isArray(translatedPayload.answer?.keyTakeaways)
        ? translatedPayload.answer.keyTakeaways
        : []
      const answer = translatedPayload.answer
        ? {
            ...translatedPayload.answer,
            keyTakeaways: sourceTakeaways.map((orig, idx) => ({
              id: orig.id,
              text:
                typeof translatedTakeaways[idx]?.text === 'string' &&
                translatedTakeaways[idx].text.trim()
                  ? translatedTakeaways[idx].text.trim()
                  : String(orig.text ?? ''),
            })),
          }
        : undefined

      let translatedSlug = slugify(title) || `article-${articleId}`
      const collision = await req.payload.find({
        collection: 'articles',
        locale,
        where: {
          and: [{ slug: { equals: translatedSlug } }, { id: { not_equals: articleId } }],
        },
        limit: 1,
        depth: 0,
      })
      if (collision.docs.length > 0) {
        translatedSlug = `${translatedSlug}-${articleId}`
      }

      const autoPublish = process.env.TRANSLATION_AUTO_PUBLISH !== 'false'
      const statuses = await readStatuses()
      const translated = {
        title,
        slug: translatedSlug,
        excerpt,
        content,
        seo,
        answer,
        translationStatus: { ...statuses, [locale]: autoPublish ? 'published' : 'draft' },
        _status: autoPublish ? ('published' as const) : ('draft' as const),
      }

      await req.payload.update({
        collection: 'articles',
        id: articleId,
        locale,
        data: translated,
        draft: !autoPublish,
        overrideAccess: true,
        context: { skipTranslation: true },
      })
    } catch (error) {
      const statuses = await readStatuses()
      await req.payload.update({
        collection: 'articles',
        id: articleId,
        locale: 'pt',
        data: { translationStatus: { ...statuses, [locale]: 'error' } },
        overrideAccess: true,
        context: { skipTranslation: true },
      })
      throw error
    }

    return {
      output: { translated: locale },
    }
  },
}
