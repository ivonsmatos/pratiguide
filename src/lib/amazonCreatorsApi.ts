import type { AffiliateMarket, AffiliateProduct } from './affiliates'
import type { AffiliateServerConfig, MarketCreatorsApiServerCredentials } from './affiliateConfig'

export type CreatorsApiOperation = 'SearchItems' | 'GetItems' | 'GetVariations' | 'GetBrowseNodes'

export type CreatorsApiResult<T> = {
  mode: 'catalog_fallback' | 'creators_api'
  market: AffiliateMarket
  operation: CreatorsApiOperation
  data: T
  fallbackReason?: string
}

export interface AffiliateCatalogProvider {
  readonly mode: 'mode_1_catalog' | 'mode_2_creators_api'
  isApiActiveForMarket(market: AffiliateMarket): boolean
  searchItems(params: {
    market: AffiliateMarket
    keywords: string
    category?: string
    limit?: number
  }): Promise<CreatorsApiResult<AffiliateProduct[]>>
  getItems(params: {
    market: AffiliateMarket
    asins: string[]
  }): Promise<CreatorsApiResult<AffiliateProduct[]>>
  getVariations(params: {
    market: AffiliateMarket
    asin: string
  }): Promise<CreatorsApiResult<AffiliateProduct[]>>
  getBrowseNodes(params: {
    market: AffiliateMarket
    categorySlug: string
  }): Promise<CreatorsApiResult<AffiliateProduct[]>>
}

type CacheEntry<T> = {
  expiresAt: number
  value: T
}

const DEFAULT_CACHE_TTL_MS = 1000 * 60 * 60 // 1h conservative cache respecting Creators API license
const MIN_REQUEST_INTERVAL_MS = 1100 // ~1 req/sec default throttle

/**
 * Dual-mode provider implementing Mode 1 (internal validated catalog without API)
 * and Mode 2 (Amazon Creators API adapter: https://affiliate-program.amazon.com/creatorsapi/docs/).
 *
 * Safety guarantees:
 * - Never executes real external HTTP calls when AMAZON_CREATORS_API_ENABLED_<MARKET> is false
 *   or credentials are missing.
 * - Any API unavailability or error automatically falls back to the internal validated catalog
 *   without breaking article rendering or publishing.
 */
export class DualModeAmazonCatalogProvider implements AffiliateCatalogProvider {
  readonly mode: 'mode_1_catalog' | 'mode_2_creators_api'
  private readonly catalog: AffiliateProduct[]
  private readonly config: AffiliateServerConfig
  private readonly cache = new Map<string, CacheEntry<AffiliateProduct[]>>()
  private readonly lastRequestByMarket = new Map<AffiliateMarket, number>()
  private readonly tokenCache = new Map<AffiliateMarket, { token: string; expiresAt: number }>()
  private readonly customTransport?: (
    op: CreatorsApiOperation,
    market: AffiliateMarket,
    payload: Record<string, unknown>,
  ) => Promise<AffiliateProduct[]>

  constructor(params: {
    catalog: AffiliateProduct[]
    config: AffiliateServerConfig
    customTransport?: (
      op: CreatorsApiOperation,
      market: AffiliateMarket,
      payload: Record<string, unknown>,
    ) => Promise<AffiliateProduct[]>
  }) {
    this.catalog = params.catalog
    this.config = params.config
    this.customTransport = params.customTransport
    const anyEnabled =
      this.isApiActiveForMarket('BR') || this.isApiActiveForMarket('US')
    this.mode = anyEnabled ? 'mode_2_creators_api' : 'mode_1_catalog'
  }

  private getCredentials(market: AffiliateMarket): MarketCreatorsApiServerCredentials {
    return this.config.creatorsApiCredentials[market]
  }

  isApiActiveForMarket(market: AffiliateMarket): boolean {
    if (this.config.enabled === false) return false
    const creds = this.getCredentials(market)
    return Boolean(
      creds?.enabled &&
        creds.credentialId &&
        creds.credentialSecret &&
        creds.credentialVersion,
    )
  }

  private getCached(key: string): AffiliateProduct[] | null {
    const entry = this.cache.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }
    return entry.value
  }

  private setCached(key: string, value: AffiliateProduct[]): void {
    this.cache.set(key, {
      expiresAt: Date.now() + DEFAULT_CACHE_TTL_MS,
      value,
    })
  }

  private checkRateLimit(market: AffiliateMarket): boolean {
    const now = Date.now()
    const prev = this.lastRequestByMarket.get(market) ?? 0
    if (now - prev < MIN_REQUEST_INTERVAL_MS) return false
    this.lastRequestByMarket.set(market, now)
    return true
  }

  private getScopedToken(market: AffiliateMarket): string | null {
    const existing = this.tokenCache.get(market)
    if (existing && Date.now() < existing.expiresAt) {
      return existing.token
    }
    return null
  }

  private fallbackSearch(market: AffiliateMarket, keywords: string, limit = 5): AffiliateProduct[] {
    const tokens = keywords
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2)
    return this.catalog
      .filter((item) => item.active && item.validationStatus === 'validated' && item.markets.includes(market))
      .filter((item) => {
        if (!tokens.length) return true
        const haystack = [
          item.id,
          item.category,
          item.name.pt,
          item.name.en,
          item.name.es,
          ...(item.keywords ?? []),
        ]
          .join(' ')
          .toLowerCase()
        return tokens.some((tok) => haystack.includes(tok))
      })
      .sort((a, b) => a.priority - b.priority)
      .slice(0, limit)
  }

  private async executeWithFallback(
    operation: CreatorsApiOperation,
    market: AffiliateMarket,
    cacheKey: string,
    payload: Record<string, unknown>,
    fallbackFn: () => AffiliateProduct[],
  ): Promise<CreatorsApiResult<AffiliateProduct[]>> {
    if (!this.isApiActiveForMarket(market)) {
      return {
        mode: 'catalog_fallback',
        market,
        operation,
        data: fallbackFn(),
        fallbackReason: 'creators_api_disabled_or_unconfigured',
      }
    }

    const cached = this.getCached(cacheKey)
    if (cached) {
      return {
        mode: 'creators_api',
        market,
        operation,
        data: cached,
      }
    }

    if (!this.checkRateLimit(market)) {
      return {
        mode: 'catalog_fallback',
        market,
        operation,
        data: fallbackFn(),
        fallbackReason: 'rate_limit_fallback',
      }
    }

    // Mode 2 transport: only runs when explicitly enabled with valid credentials and transport
    if (!this.customTransport) {
      void this.getScopedToken(market)
      return {
        mode: 'catalog_fallback',
        market,
        operation,
        data: fallbackFn(),
        fallbackReason: 'creators_api_transport_awaiting_credentials_approval',
      }
    }

    try {
      const apiItems = await this.customTransport(operation, market, payload)
      if (Array.isArray(apiItems) && apiItems.length > 0) {
        this.setCached(cacheKey, apiItems)
        return {
          mode: 'creators_api',
          market,
          operation,
          data: apiItems,
        }
      }
      return {
        mode: 'catalog_fallback',
        market,
        operation,
        data: fallbackFn(),
        fallbackReason: 'creators_api_empty_result',
      }
    } catch {
      return {
        mode: 'catalog_fallback',
        market,
        operation,
        data: fallbackFn(),
        fallbackReason: 'creators_api_unavailable',
      }
    }
  }

  async searchItems(params: {
    market: AffiliateMarket
    keywords: string
    category?: string
    limit?: number
  }): Promise<CreatorsApiResult<AffiliateProduct[]>> {
    const cacheKey = `search:${params.market}:${params.keywords}:${params.category ?? ''}`
    return this.executeWithFallback('SearchItems', params.market, cacheKey, params, () =>
      this.fallbackSearch(params.market, params.keywords, params.limit),
    )
  }

  async getItems(params: {
    market: AffiliateMarket
    asins: string[]
  }): Promise<CreatorsApiResult<AffiliateProduct[]>> {
    const normalized = params.asins.map((a) => a.trim().toUpperCase())
    const cacheKey = `items:${params.market}:${normalized.join(',')}`
    return this.executeWithFallback('GetItems', params.market, cacheKey, params, () =>
      this.catalog.filter(
        (item) =>
          item.active &&
          item.validationStatus === 'validated' &&
          item.asinByMarket?.[params.market] &&
          normalized.includes(item.asinByMarket[params.market]!.toUpperCase()),
      ),
    )
  }

  async getVariations(params: {
    market: AffiliateMarket
    asin: string
  }): Promise<CreatorsApiResult<AffiliateProduct[]>> {
    const cacheKey = `variations:${params.market}:${params.asin.toUpperCase()}`
    return this.executeWithFallback('GetVariations', params.market, cacheKey, params, () =>
      this.catalog.filter(
        (item) =>
          item.active &&
          item.validationStatus === 'validated' &&
          item.asinByMarket?.[params.market]?.toUpperCase() === params.asin.toUpperCase(),
      ),
    )
  }

  async getBrowseNodes(params: {
    market: AffiliateMarket
    categorySlug: string
  }): Promise<CreatorsApiResult<AffiliateProduct[]>> {
    const cacheKey = `nodes:${params.market}:${params.categorySlug}`
    return this.executeWithFallback('GetBrowseNodes', params.market, cacheKey, params, () =>
      this.catalog.filter(
        (item) =>
          item.active &&
          item.validationStatus === 'validated' &&
          item.markets.includes(params.market) &&
          item.relatedCategories?.includes(params.categorySlug),
      ),
    )
  }
}
