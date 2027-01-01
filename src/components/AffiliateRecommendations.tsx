'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AFFILIATE_UI_COPY,
  AMAZON_AFFILIATE_DISCLOSURE,
  getContextualAffiliateRecommendations,
  getContextualSectionTitle,
  isAffiliateMarket,
  MARKET_STOREFRONT_LABELS,
  resolveAffiliateMarket,
  type AffiliateContextInput,
  type AffiliateMarket,
  type AffiliateProduct,
  type AffiliateTagsConfig,
} from '@/lib/affiliates'
import { trackAffiliateClick, trackAffiliateImpressionSingle } from '@/lib/analytics'
import { uiCopy, type Locale } from '@/lib/site'

const MARKET_STORAGE_KEY = 'pg_affiliate_market'
const MARKET_COOKIE_NAME = 'pg_affiliate_market'
const GEO_COOKIE_NAME = 'pg_geo_country'

export type AffiliateRecommendationMode =
  | 'single'
  | 'list'
  | 'tool-result'
  | 'article'
  | 'suggested-searches'

export type AffiliateRecommendationsProps = {
  locale: Locale
  products: AffiliateProduct[]
  tags: AffiliateTagsConfig
  enabled?: boolean
  initialGeoCountry?: string | null
  enabledGlobalMarkets?: string[]
  mode?: AffiliateRecommendationMode
  placement: string
  toolId?: string
  articleSlug?: string
  categorySlug?: string
  contextCriteria?: Omit<AffiliateContextInput, 'toolId' | 'articleSlug' | 'categorySlug'>
  title?: string
  subtitle?: string
  maxItems?: number
  showMarketSelector?: boolean
  className?: string
}

function readGeoCountryCookie(): string | null {
  if (typeof document === 'undefined') return null
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${GEO_COOKIE_NAME}=([A-Z]{2})(?:;|$)`))
    return match ? match[1] : null
  } catch {
    return null
  }
}

function readManualMarketPreference(): AffiliateMarket | null {
  if (typeof window === 'undefined') return null
  try {
    const fromStorage = window.localStorage?.getItem(MARKET_STORAGE_KEY)
    if (isAffiliateMarket(fromStorage)) return fromStorage
  } catch {
    // Ignore storage read errors
  }
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${MARKET_COOKIE_NAME}=(BR|US)(?:;|$)`))
    if (match && isAffiliateMarket(match[1])) return match[1]
  } catch {
    // Ignore cookie read errors
  }
  return null
}

function persistManualMarketPreference(market: AffiliateMarket): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage?.setItem(MARKET_STORAGE_KEY, market)
  } catch {
    // Ignore storage write errors
  }
  try {
    document.cookie = `${MARKET_COOKIE_NAME}=${market}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`
  } catch {
    // Ignore cookie write errors
  }
}

export function AffiliateRecommendations({
  locale,
  products,
  tags,
  enabled = true,
  initialGeoCountry = null,
  enabledGlobalMarkets = ['US'],
  mode = 'list',
  placement,
  toolId,
  articleSlug,
  categorySlug,
  contextCriteria,
  title,
  subtitle,
  maxItems,
  showMarketSelector = true,
  className = '',
}: AffiliateRecommendationsProps) {
  const [manualMarket, setManualMarket] = useState<AffiliateMarket | null>(null)
  const [cookieGeoCountry, setCookieGeoCountry] = useState<string | null>(initialGeoCountry)
  const containerRef = useRef<HTMLElement | null>(null)
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map())

  useEffect(() => {
    const saved = readManualMarketPreference()
    if (saved) setManualMarket(saved)
    if (!initialGeoCountry) {
      const fromGeoCookie = readGeoCountryCookie()
      if (fromGeoCookie) setCookieGeoCountry(fromGeoCookie)
    }
  }, [initialGeoCountry])

  const resolvedMarket = useMemo(
    () =>
      resolveAffiliateMarket({
        manualMarket,
        geoCountry: initialGeoCountry ?? cookieGeoCountry,
        locale,
        enabledGlobalMarkets,
      }),
    [manualMarket, initialGeoCountry, cookieGeoCountry, locale, enabledGlobalMarkets],
  )

  const effectiveMaxItems = maxItems ?? (mode === 'single' ? 1 : mode === 'article' ? 3 : 4)

  const recommendations = useMemo(
    () =>
      getContextualAffiliateRecommendations({
        products,
        market: resolvedMarket.market,
        locale,
        tags,
        enabled,
        context: {
          toolId,
          articleSlug,
          categorySlug,
          ...(mode === 'suggested-searches'
            ? { recommendationTypes: ['search', 'category'] }
            : {}),
          ...contextCriteria,
        },
        maxItems: effectiveMaxItems,
      }),
    [
      products,
      resolvedMarket.market,
      locale,
      tags,
      enabled,
      toolId,
      articleSlug,
      categorySlug,
      mode,
      contextCriteria,
      effectiveMaxItems,
    ],
  )

  const contentIdForEvents = toolId ?? articleSlug ?? categorySlug ?? 'portal'
  const contentTypeForEvents: 'article' | 'tool' = toolId ? 'tool' : 'article'

  // Fire ONE affiliate_impression per individual recommendation, only when that specific
  // card is actually visible. Each payload is self-contained (no parameter leaks between
  // events) and deduplicated per recommendation by trackAffiliateImpressionSingle.
  useEffect(() => {
    if (!recommendations.length) return

    const fireFor = (rec: (typeof recommendations)[number]) => {
      trackAffiliateImpressionSingle({
        affiliate_partner: 'amazon',
        affiliate_provider: 'amazon',
        affiliate_tag: rec.link.associateTag,
        recommendation_id: rec.product.id,
        recommendation_type: rec.recommendationType,
        product_id: rec.product.id,
        product_name: rec.title,
        product_category: rec.product.category,
        content_id: contentIdForEvents,
        content_type: contentTypeForEvents,
        content_slug: articleSlug ?? toolId ?? categorySlug ?? contentIdForEvents,
        tool_id: toolId ?? '',
        language: locale,
        locale,
        market: resolvedMarket.market,
        marketplace: resolvedMarket.market,
        destination_domain: rec.link.domain,
        link_url: rec.link.url,
        placement,
        offer_id: rec.offerId,
        product_key: rec.product.productKey,
      })
    }

    if (typeof IntersectionObserver === 'undefined') {
      recommendations.forEach(fireFor)
      return
    }

    const idByEl = new Map<Element, (typeof recommendations)[number]>()
    for (const rec of recommendations) {
      const el = itemRefs.current.get(rec.product.id)
      if (el) idByEl.set(el, rec)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const rec = idByEl.get(entry.target)
            if (rec) fireFor(rec)
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.5 },
    )

    for (const el of idByEl.keys()) observer.observe(el)
    return () => observer.disconnect()
  }, [recommendations, locale, placement, resolvedMarket.market, resolvedMarket.domain, toolId, articleSlug, categorySlug, contentIdForEvents, contentTypeForEvents])

  const setItemRef = (productId: string) => (el: HTMLElement | null) => {
    if (el) itemRefs.current.set(productId, el)
    else itemRefs.current.delete(productId)
  }

  if (!enabled || recommendations.length === 0) {
    return null
  }

  const copy = AFFILIATE_UI_COPY[locale]
  const siteCopy = uiCopy[locale]
  const disclosure = AMAZON_AFFILIATE_DISCLOSURE[locale]
  const heading =
    title ??
    getContextualSectionTitle({
      locale,
      categorySlug,
      toolId,
      mode,
    })
  const transparencyHref = `/${locale}/${siteCopy.pages.transparency}`
  const isSingle = mode === 'single' || recommendations.length === 1
  const contentType = contentTypeForEvents
  const contentId = contentIdForEvents

  const handleMarketChange = (nextMarket: AffiliateMarket) => {
    setManualMarket(nextMarket)
    persistManualMarketPreference(nextMarket)
  }

  return (
    <section
      ref={containerRef}
      className={`pg-aff-section pg-aff-mode-${mode} ${className}`.trim()}
      aria-label={heading}
      data-affiliate-market={resolvedMarket.market}
      data-affiliate-source={resolvedMarket.source}
    >
      <div className="pg-aff-header">
        <div className="pg-aff-heading-wrap">
          <span className="pg-aff-badge">{copy.badge}</span>
          <h2 className="pg-aff-title">{heading}</h2>
          {subtitle ? <p className="pg-aff-subtitle">{subtitle}</p> : null}
        </div>

        {showMarketSelector ? (
          <div className="pg-aff-market-control">
            <label htmlFor={`pg-aff-market-${placement}`} className="pg-aff-market-label">
              {copy.marketSelectorLabel}
            </label>
            <select
              id={`pg-aff-market-${placement}`}
              className="pg-aff-market-select"
              value={resolvedMarket.market}
              onChange={(e) => {
                if (isAffiliateMarket(e.target.value)) {
                  handleMarketChange(e.target.value)
                }
              }}
            >
              <option value="BR">{MARKET_STOREFRONT_LABELS.BR[locale]}</option>
              <option value="US">{MARKET_STOREFRONT_LABELS.US[locale]}</option>
            </select>
          </div>
        ) : null}
      </div>

      <p className="pg-aff-disclosure">
        {disclosure}{' '}
        <a href={transparencyHref} className="pg-aff-transparency-link">
          {copy.transparencyLinkLabel}
        </a>
        .
      </p>

      {resolvedMarket.isUnconfirmedInternationalMarket ? (
        <p className="pg-aff-intl-note">{copy.intlNotice}</p>
      ) : null}

      {mode === 'suggested-searches' ? (
        <ul className="pg-aff-suggested-list">
          {recommendations.map((rec) => (
            <li key={rec.product.id} ref={setItemRef(rec.product.id)} className="pg-aff-suggested-item">
              <div className="pg-aff-suggested-text">
                <strong>{rec.product.searchTerm?.[locale] || rec.title}</strong>
                <span>{rec.technicalJustification}</span>
              </div>
              <a
                href={rec.link.url}
                target="_blank"
                rel="sponsored noopener"
                className="pg-aff-cta"
                onClick={() => {
                  trackAffiliateClick({
                    affiliate_partner: rec.link.partner,
                    affiliate_provider: rec.link.partner,
                    affiliate_tag: rec.link.associateTag,
                    recommendation_id: rec.product.id,
                    recommendation_type: rec.recommendationType,
                    product_id: rec.product.id,
                    product_name: rec.title,
                    product_category: rec.product.category,
                    content_id: contentId,
                    content_type: contentType,
                    content_slug: articleSlug ?? toolId ?? categorySlug ?? contentId,
                    tool_id: toolId ?? '',
                    language: locale,
                    locale,
                    market: rec.link.market,
                    marketplace: rec.link.market,
                    destination_domain: rec.link.domain,
                    link_url: rec.link.url,
                    placement,
                    offer_id: rec.offerId,
                    product_key: rec.product.productKey,
                  })
                }}
              >
                {rec.ctaLabel}
                <span aria-hidden="true"> →</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className={isSingle ? 'pg-aff-grid pg-aff-grid-single' : 'pg-aff-grid'}>
          {recommendations.map((rec) => (
            <article key={rec.product.id} ref={setItemRef(rec.product.id)} className="pg-aff-card">
              {rec.product.imageUrl ? (
                <div className="pg-aff-card-media">
                  <img
                    src={rec.product.imageUrl}
                    alt={rec.title}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : null}

              <div className="pg-aff-card-body">
                <span className="pg-aff-type-pill">
                  {copy.typeLabels[rec.recommendationType]}
                </span>
                <h3 className="pg-aff-card-title">{rec.title}</h3>
                <p className="pg-aff-card-desc">{rec.description}</p>
                <p className="pg-aff-card-rationale">
                  <strong>{copy.whyRecommended}:</strong> {rec.technicalJustification}
                </p>
              </div>

              <div className="pg-aff-card-footer">
                <a
                  href={rec.link.url}
                  target="_blank"
                  rel="sponsored noopener"
                  className="pg-aff-cta"
                  onClick={() => {
                    trackAffiliateClick({
                      affiliate_partner: rec.link.partner,
                      affiliate_provider: rec.link.partner,
                      affiliate_tag: rec.link.associateTag,
                      recommendation_id: rec.product.id,
                      recommendation_type: rec.recommendationType,
                      product_id: rec.product.id,
                      product_name: rec.title,
                      product_category: rec.product.category,
                      content_id: contentId,
                      content_type: contentType,
                      content_slug: articleSlug ?? toolId ?? categorySlug ?? contentId,
                      tool_id: toolId ?? '',
                      language: locale,
                      locale,
                      market: rec.link.market,
                      marketplace: rec.link.market,
                        destination_domain: rec.link.domain,
                      link_url: rec.link.url,
                      placement,
                    })
                  }}
                >
                  {rec.ctaLabel}
                  <span aria-hidden="true"> →</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
