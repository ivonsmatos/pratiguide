import type { CollectionAfterChangeHook } from 'payload'

/**
 * Queues automatic contextual affiliate analysis when an article is published.
 * Strictly non-blocking: any failure is silently caught so publishing is never interrupted.
 */
export const queueAffiliateAnalysis: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (doc._status !== 'published' || req.context?.skipAffiliateAnalysis) {
    return doc
  }

  try {
    await req.payload.jobs.queue({
      task: 'process-article-affiliates' as never,
      input: {
        articleId: String(doc.id),
        batchId: 'auto-article-publish',
      } as never,
    })
  } catch {
    // Non-blocking: editorial publishing must never fail due to affiliate queueing
  }

  return doc
}
