import type { CollectionAfterChangeHook } from 'payload'

export const queueTranslations: CollectionAfterChangeHook = async ({
  doc,
  operation,
  previousDoc,
  req,
}) => {
  const becamePublished = doc._status === 'published'

  if (
    req.locale !== 'pt' ||
    !becamePublished ||
    req.context.skipTranslation ||
    doc.localOnly === true ||
    (doc.originLocale && doc.originLocale !== 'pt')
  ) {
    return doc
  }

  await Promise.all(
    (['en', 'es'] as const).map((locale) =>
      req.payload.jobs.queue({
        task: 'translate-article',
        input: { articleId: String(doc.id), locale },
      }),
    ),
  )

  return doc
}
