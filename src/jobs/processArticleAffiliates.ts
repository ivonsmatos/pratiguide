import type { TaskConfig } from 'payload'
import { loadAffiliateCatalog } from '../lib/affiliateCatalog.ts'
import { analyzeArticleForAffiliates } from '../lib/affiliateRelevanceEngine.ts'

/**
 * Automated background job for new & updated articles (Section 9 & 18).
 * Non-blocking: never interrupts article publishing if no commercial match exists
 * or if Creators API is disabled/unavailable.
 */
export const processArticleAffiliatesTask: TaskConfig<{
  input: { articleId: string; batchId?: string }
  output: {
    skipped?: boolean
    reason?: string
    articleId?: string
    autoPublished?: number
    pendingReview?: number
    hasCommercialOpportunity?: boolean
  }
}> = {
  slug: 'process-article-affiliates',
  inputSchema: [
    { name: 'articleId', type: 'text', required: true },
    { name: 'batchId', type: 'text' },
  ],
  retries: 2,
  handler: async ({ input, req }) => {
    if (!input?.articleId) {
      return { output: { skipped: true, reason: 'missing_article_id' } }
    }

    try {
      const article = await req.payload.findByID({
        collection: 'articles',
        id: input.articleId,
        locale: 'pt',
        draft: false,
        depth: 1,
      })

      if (!article || article._status !== 'published') {
        return { output: { skipped: true, reason: 'not_published' } }
      }

      const categorySlug =
        typeof article.category === 'object' && article.category && 'slug' in article.category
          ? String(article.category.slug ?? '')
          : undefined

      const catalog = await loadAffiliateCatalog(req.payload)
      const analysis = analyzeArticleForAffiliates({
        article: {
          id: String(article.id),
          slug: String(article.slug ?? ''),
          title: String(article.title ?? ''),
          excerpt: typeof article.excerpt === 'string' ? article.excerpt : '',
          categorySlug,
          locale: 'pt',
        },
        catalog,
      })

      const selected = [...analysis.autoPublished, ...analysis.pendingReview]
      for (const match of selected) {
        const relationKey = `article:${article.id}:${match.productId}`
        const existing = await req.payload.find({
          collection: 'content-affiliate-relations' as never,
          where: { relationKey: { equals: relationKey } },
          limit: 1,
          depth: 0,
        })

        const data = {
          relationKey,
          contentType: 'article',
          contentId: String(article.id),
          contentSlug: String(article.slug ?? ''),
          productInternalId: match.productId,
          recommendationType: match.recommendationType,
          relevanceScore: match.score,
          status: match.decision,
          placement: match.placement,
          batchId: input.batchId || 'auto-article-hook',
          matchedSignals: match.matchedSignals,
        }

        if (existing.docs[0]) {
          await req.payload.update({
            collection: 'content-affiliate-relations' as never,
            id: String((existing.docs[0] as { id: string | number }).id),
            data: data as never,
          })
        } else {
          await req.payload.create({
            collection: 'content-affiliate-relations' as never,
            data: data as never,
          })
        }
      }

      return {
        output: {
          articleId: String(article.id),
          autoPublished: analysis.autoPublished.length,
          pendingReview: analysis.pendingReview.length,
          hasCommercialOpportunity: analysis.hasCommercialOpportunity,
        },
      }
    } catch {
      // Never break editorial publishing pipeline on affiliate analysis error
      return { output: { skipped: true, reason: 'non_blocking_error' } }
    }
  },
}
