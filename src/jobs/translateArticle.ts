import type { TaskConfig } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { translateDeep, translateText } from '../services/translate.ts'

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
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
      const title = await translateText(String(source.title ?? ''), locale, terms)
      const excerpt = await translateText(String(source.excerpt ?? ''), locale, terms)
      const content = await translateDeep(source.content, locale, terms)
      const seo = await translateDeep(source.seo, locale, terms)
      const translatedAnswer = await translateDeep(source.answer, locale, terms)
      const translatedTakeaways = Array.isArray(translatedAnswer?.keyTakeaways)
        ? translatedAnswer.keyTakeaways.flatMap((takeaway) =>
            takeaway?.id && typeof takeaway.text === 'string'
              ? [{ id: String(takeaway.id), text: takeaway.text }]
              : [],
          )
        : []
      const answerWithoutTakeaways = translatedAnswer
        ? Object.fromEntries(
            Object.entries(translatedAnswer).filter(([key]) => key !== 'keyTakeaways'),
          )
        : translatedAnswer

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
        answer: answerWithoutTakeaways,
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

      for (const takeaway of translatedTakeaways) {
        await req.payload.db.drizzle.execute(sql`
          INSERT INTO articles_answer_key_takeaways_locales
            (text, _locale, _parent_id)
          VALUES
            (${takeaway.text}, ${locale}::_locales, ${takeaway.id})
          ON CONFLICT (_locale, _parent_id)
          DO UPDATE SET text = EXCLUDED.text
        `)
      }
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
