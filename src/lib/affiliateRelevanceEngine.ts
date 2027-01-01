import type { AffiliateProduct, AffiliateRecommendationType, CategoryFallbackSearch } from './affiliates'
import type { Locale } from './site'

/**
 * Optional category fallback. When enabled, any article that would otherwise receive no
 * recommendation gets exactly one contextual `search` recommendation for its category.
 * Disabled by default so existing behavior (and tests) are unchanged.
 */
export type FallbackOptions = {
  enabled: boolean
  searches: Record<string, CategoryFallbackSearch>
}

const HIGH_AFFINITY_FALLBACK_CATEGORIES = new Set([
  'homelab-self-hosting-nas',
  'automacao-residencial-local-sem-nuvem',
  'seguranca-digital-pratica',
  'energia-em-casa',
])

export type RelevanceDecision = 'auto_published' | 'pending_review' | 'discarded'

export type RelevanceThresholds = {
  autoPublishMin: number // default: 85 (85-100)
  reviewMin: number // default: 70 (70-84; <70 discarded)
  maxRecommendationsPerArticle: number // default: 3
}

export const DEFAULT_RELEVANCE_THRESHOLDS: RelevanceThresholds = {
  autoPublishMin: 85,
  reviewMin: 70,
  maxRecommendationsPerArticle: 3,
}

export type ArticleAnalysisInput = {
  id: string
  slug: string
  title: string
  excerpt?: string
  bodyText?: string
  categorySlug?: string
  locale: Locale
  keywords?: string[]
}

export type ScoredAffiliateMatch = {
  productId: string
  recommendationType: AffiliateRecommendationType
  score: number
  decision: RelevanceDecision
  placement: 'post-content' | 'suggested-searches' | 'in-content'
  matchedSignals: string[]
  requiresLinkValidation: boolean
}

export type ArticleCommercialAnalysis = {
  articleId: string
  slug: string
  locale: Locale
  categorySlug: string | null
  detectedTechnologies: string[]
  searchIntent: 'transactional_setup' | 'how_to_practical' | 'informational_only'
  hasCommercialOpportunity: boolean
  matches: ScoredAffiliateMatch[]
  autoPublished: ScoredAffiliateMatch[]
  pendingReview: ScoredAffiliateMatch[]
  pendingProposals: string[]
}

/**
 * Categories where pure informational content should NOT be force-monetized
 * unless explicit hardware keywords appear.
 */
const LOW_COMMERCIAL_CATEGORIES = new Set([
  'genealogia-historia-da-familia',
  'meliponicultura-abelhas-sem-ferrao',
])

const TECHNOLOGY_SIGNALS: Array<{ term: string; pattern: RegExp; categoryHint: string }> = [
  { term: 'NAS', pattern: /\b(nas|synology|truenas|qnap|ugreen|raid\s*[0156]|raid\s*10)\b/i, categoryHint: 'nas_enclosure' },
  { term: 'HD NAS CMR', pattern: /\b(cmr|smr|ironwolf|wd\s*red|disco[s]?\s+nas|hard\s+drive|hd\s+\d+\s*tb)\b/i, categoryHint: 'nas_hdd' },
  { term: 'NVMe SSD', pattern: /\b(nvme|m\.2|ssd|cache\s+ssd)\b/i, categoryHint: 'ssd_nvme' },
  { term: 'HomeLab / Mini PC', pattern: /\b(homelab|proxmox|mini\s*pc|n100|docker|self-hosting|servidor\s+dom[eé]stico)\b/i, categoryHint: 'mini_pc' },
  { term: 'Raspberry Pi', pattern: /\b(raspberry\s*pi|rpi\s*[345]|microsd|sbc)\b/i, categoryHint: 'raspberry_pi' },
  { term: 'Zigbee / Home Assistant', pattern: /\b(zigbee|zigbee2mqtt|zha|home\s+assistant|mmwave|sensor\s+de\s+presen[çc]a|tomada\s+inteligente|matter|thread)\b/i, categoryHint: 'smart_home' },
  { term: 'Nobreak / UPS', pattern: /\b(nobreak|ups|senoidal|queda\s+de\s+energia|bateria|watt[ií]metro|consumo\s+el[eé]trico)\b/i, categoryHint: 'ups' },
  { term: 'Backup 3-2-1', pattern: /\b(backup\s+3-2-1|hd\s+externo|external\s+drive|c[oó]pia\s+externa)\b/i, categoryHint: 'backup_drive' },
  { term: 'Redes / Switch / PoE', pattern: /\b(2\.5gbe|switch|gigabit|poe|wireguard|roteador|router|ethernet|access\s+point|wi-fi)\b/i, categoryHint: 'networking' },
  { term: 'Segurança FIDO2 / 2FA', pattern: /\b(yubikey|fido2|passkey|chave\s+f[ií]sica|2fa|autentica[çc][aã]o\s+em\s+duas\s+etapas|ssh)\b/i, categoryHint: 'security_key' },
]

function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Evaluates an article against the affiliate catalog with a transparent 0-100 relevance score.
 * - 85-100: auto_published (only when the link is validated)
 * - 70-84: pending_review
 * - <70: discarded (never forces monetization on unrelated informational articles)
 */
export function analyzeArticleForAffiliates(params: {
  article: ArticleAnalysisInput
  catalog: AffiliateProduct[]
  thresholds?: Partial<RelevanceThresholds>
  fallback?: FallbackOptions
}): ArticleCommercialAnalysis {
  const { article, catalog } = params
  const thresholds: RelevanceThresholds = {
    ...DEFAULT_RELEVANCE_THRESHOLDS,
    ...(params.thresholds ?? {}),
  }

  const fullText = [
    article.title,
    article.excerpt ?? '',
    article.bodyText ?? '',
    (article.keywords ?? []).join(' '),
  ].join(' ')
  const normalizedFull = normalizeText(fullText)
  const normalizedTitle = normalizeText(article.title)

  const detectedTechnologies: string[] = []
  const hintedCategories = new Set<string>()
  for (const sig of TECHNOLOGY_SIGNALS) {
    if (sig.pattern.test(fullText)) {
      detectedTechnologies.push(sig.term)
      hintedCategories.add(sig.categoryHint)
    }
  }

  const isLowCommercialCategory = Boolean(
    article.categorySlug && LOW_COMMERCIAL_CATEGORIES.has(article.categorySlug),
  )

  const hasSetupIntent =
    /\b(como\s+escolher|como\s+montar|guia|tutorial|instala[çc][aã]o|configurar|comparativo|how\s+to|setup|build|choose|gu[ií]a|instalar|elegir)\b/i.test(
      fullText,
    )

  const searchIntent: ArticleCommercialAnalysis['searchIntent'] =
    detectedTechnologies.length > 0 && hasSetupIntent
      ? 'transactional_setup'
      : detectedTechnologies.length > 0
        ? 'how_to_practical'
        : 'informational_only'

  const scored: ScoredAffiliateMatch[] = []
  const seenIds = new Set<string>()

  for (const item of catalog) {
    if (!item.active || seenIds.has(item.id)) continue
    seenIds.add(item.id)

    let score = 0
    const signals: string[] = []

    // 1. Direct article slug mapping (strongest editorial signal: +50)
    if (item.relatedArticleSlugs?.includes(article.slug)) {
      score += 50
      signals.push('direct_article_match')
    }

    // 2. Category alignment (+25)
    if (article.categorySlug && item.relatedCategories?.includes(article.categorySlug)) {
      score += 25
      signals.push(`category:${article.categorySlug}`)
    }

    // 3. Technical signal / category hint match (+25)
    if (hintedCategories.has(item.category)) {
      score += 25
      signals.push(`tech_hint:${item.category}`)
    }

    // 4. Keyword match in title (+18) or body (+10)
    const itemKeywords = (item.keywords ?? []).map(normalizeText).filter(Boolean)
    const titleHit = itemKeywords.some((kw) => normalizedTitle.includes(kw))
    const bodyHit = itemKeywords.some((kw) => normalizedFull.includes(kw))
    if (titleHit) {
      score += 18
      signals.push('title_keyword_match')
    } else if (bodyHit) {
      score += 10
      signals.push('body_keyword_match')
    }

    // 5. Practical setup / buying intent bonus (+10)
    if (searchIntent === 'transactional_setup' && score >= 40) {
      score += 10
      signals.push('practical_setup_intent')
    }

    // 6. Validated link & multi-market readiness bonus (+10)
    if (item.validationStatus === 'validated' && item.availabilityConfirmed) {
      score += 10
      signals.push('validated_link')
    }

    // Penalty for low-commercial categories when there is no explicit keyword/tech match
    if (isLowCommercialCategory && !titleHit && !hintedCategories.has(item.category)) {
      score = Math.min(score, 40)
    }

    const clampedScore = Math.max(0, Math.min(100, score))

    let decision: RelevanceDecision = 'discarded'
    if (clampedScore >= thresholds.autoPublishMin && item.validationStatus === 'validated') {
      decision = 'auto_published'
    } else if (clampedScore >= thresholds.reviewMin) {
      decision = 'pending_review'
    }

    if (decision !== 'discarded') {
      scored.push({
        productId: item.id,
        recommendationType: item.recommendationType,
        score: clampedScore,
        decision,
        placement:
          item.recommendationType === 'search' ? 'suggested-searches' : 'post-content',
        matchedSignals: signals,
        requiresLinkValidation: item.validationStatus !== 'validated',
      })
    }
  }

  scored.sort((a, b) => b.score - a.score)

  const autoPublished = scored
    .filter((m) => m.decision === 'auto_published')
    .slice(0, thresholds.maxRecommendationsPerArticle)

  const pendingReview = scored
    .filter((m) => m.decision === 'pending_review')
    .slice(0, thresholds.maxRecommendationsPerArticle)

  const pendingProposals: string[] = []
  if (detectedTechnologies.length > 0 && autoPublished.length === 0 && pendingReview.length === 0) {
    pendingProposals.push(
      `Proposta pendente para ${article.slug}: ${detectedTechnologies.join(', ')}`,
    )
  }

  // Level 2/4 category fallback: only when enabled and nothing else matched.
  // Guarantees every article can have one safe contextual search recommendation.
  const fallbackOpts = params.fallback
  if (
    fallbackOpts?.enabled &&
    autoPublished.length === 0 &&
    pendingReview.length === 0 &&
    article.categorySlug &&
    fallbackOpts.searches[article.categorySlug]
  ) {
    const fb = fallbackOpts.searches[article.categorySlug]
    autoPublished.push({
      productId: `fallback-${fb.categorySlug}`,
      recommendationType: 'search',
      score: computeFallbackScore(fb.categorySlug, searchIntent),
      decision: 'auto_published',
      placement: 'suggested-searches',
      matchedSignals: [`category_fallback:${fb.categorySlug}`],
      requiresLinkValidation: false,
    })
  }

  return {
    articleId: article.id,
    slug: article.slug,
    locale: article.locale,
    categorySlug: article.categorySlug ?? null,
    detectedTechnologies,
    searchIntent,
    hasCommercialOpportunity: autoPublished.length > 0 || pendingReview.length > 0 || pendingProposals.length > 0,
    matches: scored,
    autoPublished,
    pendingReview,
    pendingProposals,
  }
}

/**
 * Honest relevance score for a category fallback (never inflated to cross the
 * auto-publish threshold): base category-commercial strength + search-intent adjustment,
 * clamped to 84 so it never masquerades as a high-confidence product match.
 */
function computeFallbackScore(
  categorySlug: string,
  searchIntent: ArticleCommercialAnalysis['searchIntent'],
): number {
  const base = LOW_COMMERCIAL_CATEGORIES.has(categorySlug)
    ? 60
    : HIGH_AFFINITY_FALLBACK_CATEGORIES.has(categorySlug)
      ? 72
      : 68
  const intentAdj =
    searchIntent === 'transactional_setup' ? 8 : searchIntent === 'how_to_practical' ? 4 : 0
  return Math.max(0, Math.min(84, base + intentAdj))
}
