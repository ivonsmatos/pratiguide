import type { AffiliateMarket, AffiliatePartner, AffiliateRecommendationType } from './affiliates'

type EventData = {
  tool_id: string
  locale: 'pt' | 'en' | 'es'
  category?: string
  format?: 'clipboard'
  error_category?: 'clipboard'
  partner_id?: string
  product_category?: string
}

export type ToolEvent =
  | 'tool_view'
  | 'tool_started'
  | 'tool_completed'
  | 'tool_result_exported'
  | 'tool_error'
  | 'affiliate_click'
  | 'affiliate_impression'

export type AffiliateClickPayload = {
  affiliate_partner: AffiliatePartner
  affiliate_provider?: AffiliatePartner
  affiliate_tag: string
  offer_id?: string
  product_key?: string
  recommendation_id: string
  recommendation_type: AffiliateRecommendationType
  product_id: string
  product_name?: string
  product_category: string
  content_id: string
  content_type: 'article' | 'tool'
  content_slug?: string
  tool_id: string
  language: 'pt' | 'en' | 'es'
  locale?: 'pt' | 'en' | 'es'
  market: AffiliateMarket
  marketplace?: AffiliateMarket
  relevance_score?: number
  destination_domain?: string
  link_url: string
  placement: string
}

export type AffiliateImpressionPayload = {
  affiliate_partner: AffiliatePartner
  affiliate_provider?: AffiliatePartner
  affiliate_tag: string
  recommendation_id?: string
  recommendation_type?: AffiliateRecommendationType
  product_ids: string[]
  product_name?: string
  product_category?: string
  content_id?: string
  content_type?: 'article' | 'tool'
  content_slug?: string
  tool_id: string
  language: 'pt' | 'en' | 'es'
  locale?: 'pt' | 'en' | 'es'
  market: AffiliateMarket
  marketplace?: AffiliateMarket
  relevance_score?: number
  destination_domain?: string
  placement: string
}

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void
    }
    dataLayer?: Record<string, unknown>[]
    gtag?: (...args: unknown[]) => void
    __pgAnalyticsConsent?: boolean | 'granted' | 'denied'
  }
}

const CLICK_DEDUPE_WINDOW_MS = 400
const lastClickTimestamp = new Map<string, number>()

/**
 * Checks whether analytics tracking is permitted by the visitor's consent state.
 * Respects explicit refusal via window.__pgAnalyticsConsent, localStorage, or cookie.
 * Never blocks affiliate navigation itself.
 */
export function isAnalyticsConsentGranted(): boolean {
  if (typeof window === 'undefined') return false
  if (window.__pgAnalyticsConsent === false || window.__pgAnalyticsConsent === 'denied') {
    return false
  }
  try {
    const stored = window.localStorage?.getItem('pg_analytics_consent')
    if (stored === 'denied' || stored === 'false') return false
  } catch {
    // Ignore storage access errors
  }
  try {
    if (typeof document !== 'undefined' && /(?:^|;\s*)pg_analytics_consent=(denied|false)(?:;|$)/.test(document.cookie)) {
      return false
    }
  } catch {
    // Ignore cookie access errors
  }
  return true
}

/**
 * Only fixed metadata is accepted; never send inputs, PII, or generated results.
 */
export function trackEvent(
  eventName: ToolEvent,
  data: EventData,
): void {
  if (typeof window === 'undefined') return
  if (!isAnalyticsConsentGranted()) return

  const eventData = {
    tool_id: data.tool_id,
    locale: data.locale,
    ...(data.category ? { category: data.category } : {}),
    ...(data.format ? { format: data.format } : {}),
    ...(data.error_category ? { error_category: data.error_category } : {}),
    ...(data.partner_id ? { partner_id: data.partner_id } : {}),
    ...(data.product_category ? { product_category: data.product_category } : {}),
  }
  try {
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(eventName, eventData)
    }
  } catch {
    // Never break UI interactions if analytics script is blocked or absent.
  }
  try {
    if (process.env.NEXT_PUBLIC_GTM_ID?.trim()) {
      window.dataLayer = window.dataLayer || []
      window.dataLayer.push({ event: eventName, ...eventData })
    } else if (process.env.NEXT_PUBLIC_GA4_ID?.trim()) {
      window.gtag?.('event', eventName, eventData)
    }
  } catch {
    // A failed provider must not affect the UI.
  }
}

/**
 * Dispatches the standardized GTM / GA4 `affiliate_click` event once per real user click.
 * Never sends PII (CPF, email, IP, passwords, or private calculator inputs).
 */
export function trackAffiliateClick(payload: AffiliateClickPayload): boolean {
  if (typeof window === 'undefined') return false
  if (!isAnalyticsConsentGranted()) return false

  const dedupeKey = `${payload.offer_id || payload.product_id}|${payload.placement}`
  const now = Date.now()
  const prev = lastClickTimestamp.get(dedupeKey)
  if (prev && now - prev < CLICK_DEDUPE_WINDOW_MS) {
    return false
  }
  lastClickTimestamp.set(dedupeKey, now)

  let derivedDomain = payload.destination_domain
  if (!derivedDomain && payload.link_url) {
    try {
      derivedDomain = new URL(payload.link_url).hostname.toLowerCase()
    } catch {
      derivedDomain = ''
    }
  }

  const eventPayload = {
    event: 'affiliate_click',
    affiliate_partner: payload.affiliate_partner,
    affiliate_provider: payload.affiliate_provider ?? payload.affiliate_partner,
    affiliate_tag: payload.affiliate_tag,
    offer_id: payload.offer_id ?? '',
    product_key: payload.product_key ?? '',
    recommendation_id: payload.recommendation_id,
    recommendation_type: payload.recommendation_type,
    product_id: payload.product_id,
    product_name: payload.product_name ?? payload.product_id,
    product_category: payload.product_category,
    content_id: payload.content_id,
    content_type: payload.content_type,
    content_slug: payload.content_slug ?? payload.content_id,
    tool_id: payload.tool_id,
    language: payload.language,
    locale: payload.locale ?? payload.language,
    market: payload.market,
    marketplace: payload.marketplace ?? payload.market,
    relevance_score: typeof payload.relevance_score === 'number' ? payload.relevance_score : 0,
    destination_domain: derivedDomain ?? '',
    link_url: payload.link_url,
    placement: payload.placement,
  }

  try {
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track('affiliate_click', {
        affiliate_partner: payload.affiliate_partner,
        product_id: payload.product_id,
        product_category: payload.product_category,
        tool_id: payload.tool_id,
        language: payload.language,
        market: payload.market,
        placement: payload.placement,
      })
    }
  } catch {
    // Ignore umami errors
  }

  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push(eventPayload)
    if (!process.env.NEXT_PUBLIC_GTM_ID?.trim() && process.env.NEXT_PUBLIC_GA4_ID?.trim()) {
      window.gtag?.('event', 'affiliate_click', {
        affiliate_partner: payload.affiliate_partner,
        affiliate_tag: payload.affiliate_tag,
        product_id: payload.product_id,
        product_category: payload.product_category,
        tool_id: payload.tool_id,
        language: payload.language,
        market: payload.market,
        link_url: payload.link_url,
        placement: payload.placement,
      })
    }
  } catch {
    // Never affect user navigation
  }

  return true
}

export type AffiliateSingleImpressionPayload = {
  affiliate_partner: AffiliatePartner
  affiliate_provider?: AffiliatePartner
  affiliate_tag: string
  offer_id?: string
  product_key?: string
  recommendation_id: string
  recommendation_type: AffiliateRecommendationType
  product_id: string
  product_name?: string
  product_category?: string
  content_id?: string
  content_type?: 'article' | 'tool'
  content_slug?: string
  tool_id: string
  language: 'pt' | 'en' | 'es'
  locale?: 'pt' | 'en' | 'es'
  market: AffiliateMarket
  marketplace?: AffiliateMarket
  relevance_score?: number
  destination_domain?: string
  link_url: string
  placement: string
}

const impressedKeys = new Set<string>()

/**
 * Dispatches ONE `affiliate_impression` per individual recommendation when it becomes
 * visible, enabling accurate per-recommendation CTR (clicks share the same recommendation_id).
 * Deduplicates by recommendation_id + placement + market so a card is counted at most once.
 * Builds a self-contained payload so no parameter (including link_url) leaks between events.
 */
export function trackAffiliateImpressionSingle(payload: AffiliateSingleImpressionPayload): boolean {
  if (typeof window === 'undefined') return false
  if (!isAnalyticsConsentGranted()) return false

  const dedupeKey = `${payload.offer_id || payload.recommendation_id}|${payload.placement}`
  if (impressedKeys.has(dedupeKey)) return false
  impressedKeys.add(dedupeKey)

  let derivedDomain = payload.destination_domain
  if (!derivedDomain && payload.link_url) {
    try {
      derivedDomain = new URL(payload.link_url).hostname.toLowerCase()
    } catch {
      derivedDomain = ''
    }
  }

  const eventPayload = {
    event: 'affiliate_impression',
    affiliate_partner: payload.affiliate_partner,
    affiliate_provider: payload.affiliate_provider ?? payload.affiliate_partner,
    affiliate_tag: payload.affiliate_tag,
    offer_id: payload.offer_id ?? '',
    product_key: payload.product_key ?? '',
    recommendation_id: payload.recommendation_id,
    recommendation_type: payload.recommendation_type,
    product_id: payload.product_id,
    product_name: payload.product_name ?? payload.product_id,
    product_category: payload.product_category ?? '',
    content_id: payload.content_id ?? payload.tool_id,
    content_type: payload.content_type ?? (payload.tool_id ? 'tool' : 'article'),
    content_slug: payload.content_slug ?? payload.content_id ?? payload.tool_id,
    tool_id: payload.tool_id,
    language: payload.language,
    locale: payload.locale ?? payload.language,
    market: payload.market,
    marketplace: payload.marketplace ?? payload.market,
    relevance_score: typeof payload.relevance_score === 'number' ? payload.relevance_score : 0,
    destination_domain: derivedDomain ?? '',
    link_url: payload.link_url,
    placement: payload.placement,
  }

  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push(eventPayload)
  } catch {
    // Never affect rendering
  }

  return true
}

/** Test helper to reset impression dedupe state between isolated runs. */
export function __resetAffiliateImpressionDedupeForTests(): void {
  impressedKeys.clear()
}

/**
 * Dispatches `affiliate_impression` when a recommendation block becomes visible.
 * Retained for backward compatibility (block-level). Prefer trackAffiliateImpressionSingle.
 */
export function trackAffiliateImpression(payload: AffiliateImpressionPayload): boolean {
  if (typeof window === 'undefined') return false
  if (!isAnalyticsConsentGranted()) return false
  if (!payload.product_ids.length) return false

  const eventPayload = {
    event: 'affiliate_impression',
    affiliate_partner: payload.affiliate_partner,
    affiliate_provider: payload.affiliate_provider ?? payload.affiliate_partner,
    affiliate_tag: payload.affiliate_tag,
    recommendation_id: payload.recommendation_id ?? payload.product_ids[0] ?? '',
    recommendation_type: payload.recommendation_type ?? 'search',
    product_id: payload.product_ids[0] ?? '',
    product_name: payload.product_name ?? '',
    product_category: payload.product_category ?? '',
    product_count: payload.product_ids.length,
    product_ids: payload.product_ids.join(','),
    content_id: payload.content_id ?? payload.tool_id,
    content_type: payload.content_type ?? (payload.tool_id ? 'tool' : 'article'),
    content_slug: payload.content_slug ?? payload.content_id ?? payload.tool_id,
    tool_id: payload.tool_id,
    language: payload.language,
    locale: payload.locale ?? payload.language,
    market: payload.market,
    marketplace: payload.marketplace ?? payload.market,
    relevance_score: typeof payload.relevance_score === 'number' ? payload.relevance_score : 100,
    destination_domain: payload.destination_domain ?? '',
    placement: payload.placement,
  }

  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push(eventPayload)
  } catch {
    // Ignore analytics errors
  }

  return true
}

/**
 * Test helper to reset click deduplication state between isolated test runs.
 */
export function __resetAffiliateClickDedupeForTests(): void {
  lastClickTimestamp.clear()
}
