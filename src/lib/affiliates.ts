import type { Locale } from './site'

export type AffiliatePartner = 'amazon'

/**
 * Phase 1 active Amazon storefronts:
 * - BR: amazon.com.br (AMAZON_ASSOCIATE_TAG_BR)
 * - US: amazon.com (AMAZON_ASSOCIATE_TAG_US, also serving international markets
 *   only where compatible / enabled via Global Earning or OneLink).
 */
export type AffiliateMarket = 'BR' | 'US'

/**
 * Three recommendation types supported in Mode 1 (without API) and Mode 2 (with Creators API):
 * - product: specific validated product (ASIN / official product URL)
 * - search: contextual Amazon search results link
 * - category: official Amazon category / browse node link
 */
export type AffiliateRecommendationType = 'product' | 'search' | 'category'

export type AffiliateValidationStatus = 'validated' | 'pending_validation' | 'invalid'

export type AffiliateLinkSource = 'sitestripe' | 'official_catalog' | 'creators_api'

export type AffiliateProductCategory =
  | 'nas_hdd'
  | 'ssd_nvme'
  | 'nas_enclosure'
  | 'raid_controller'
  | 'ups'
  | 'backup_drive'
  | 'networking'
  | 'mini_pc'
  | 'raspberry_pi'
  | 'smart_home'
  | 'security_key'
  | 'power_energy'
  | 'dev_accessories'
  | 'hardware_general'

export type AffiliateTagsConfig = {
  BR?: string
  US?: string
}

export type AffiliateRuntimeConfig = {
  enabled?: boolean
  tags: AffiliateTagsConfig
  enabledGlobalMarkets: string[]
  creatorsApiEnabled?: Record<AffiliateMarket, boolean>
}

export type AffiliateRecommendationCriteria = {
  minDrives?: number
  maxDrives?: number
  minSizeTB?: number
  maxSizeTB?: number
  raidLevels?: string[]
  purposes?: string[]
}

export type AffiliateProduct = {
  id: string
  recommendationType: AffiliateRecommendationType
  searchTerm?: Partial<Record<Locale, string>>
  asinByMarket?: Partial<Record<AffiliateMarket, string>>
  name: Record<Locale, string>
  category: AffiliateProductCategory
  description: Record<Locale, string>
  technicalJustification: Record<Locale, string>
  languages?: Locale[]
  markets: AffiliateMarket[]
  officialUrls: Partial<Record<AffiliateMarket, string>>
  linkSource: AffiliateLinkSource
  validationStatus: AffiliateValidationStatus
  validatedAt?: string | null
  imageUrl?: string | null
  availabilityConfirmed: boolean
  relatedTools?: string[]
  relatedCategories?: string[]
  relatedArticleSlugs?: string[]
  keywords?: string[]
  criteria?: AffiliateRecommendationCriteria
  active: boolean
  priority: number
  updatedAt: string
}

export type MarketResolutionSource = 'manual' | 'geo' | 'locale-fallback'

export type ResolvedAffiliateMarket = {
  market: AffiliateMarket
  domain: string
  source: MarketResolutionSource
  geoCountry: string | null
  isGlobalOneLinkEnabled: boolean
  isUnconfirmedInternationalMarket: boolean
}

export type AffiliateLinkResult =
  | {
      valid: true
      url: string
      associateTag: string
      market: AffiliateMarket
      domain: string
      partner: AffiliatePartner
      recommendationType: AffiliateRecommendationType
    }
  | {
      valid: false
      reason:
        | 'system_disabled'
        | 'inactive_product'
        | 'availability_unconfirmed'
        | 'not_validated'
        | 'missing_associate_tag'
        | 'market_not_supported'
        | 'invalid_url'
    }

export type AffiliateContextInput = {
  toolId?: string
  articleSlug?: string
  categorySlug?: string
  drives?: number
  sizeTB?: number
  raidLevel?: string
  purpose?: string
  recommendationTypes?: AffiliateRecommendationType[]
}

export type ResolvedAffiliateRecommendation = {
  product: AffiliateProduct
  link: Extract<AffiliateLinkResult, { valid: true }>
  title: string
  description: string
  technicalJustification: string
  ctaLabel: string
  recommendationType: AffiliateRecommendationType
}

/**
 * Strict Amazon domain allowlist for Phase 1.
 * Never apply the US associate tag directly to unverified international domains
 * (e.g. amazon.es, amazon.de, amazon.co.uk) without explicit program compatibility.
 */
export const ALLOWED_AMAZON_DOMAINS: Readonly<Record<AffiliateMarket, string>> = {
  BR: 'www.amazon.com.br',
  US: 'www.amazon.com',
}

export const ALLOWED_AMAZON_HOSTNAMES: ReadonlySet<string> = new Set(
  Object.values(ALLOWED_AMAZON_DOMAINS),
)

export const MARKET_STOREFRONT_LABELS: Record<AffiliateMarket, Record<Locale, string>> = {
  BR: {
    pt: 'Brasil (Amazon.com.br)',
    en: 'Brazil (Amazon.com.br)',
    es: 'Brasil (Amazon.com.br)',
  },
  US: {
    pt: 'EUA e Internacional (Amazon.com)',
    en: 'US & International (Amazon.com)',
    es: 'EE. UU. e Internacional (Amazon.com)',
  },
}

/**
 * Exact mandatory Amazon Associates disclosures in PT, EN, and ES.
 */
export const AMAZON_AFFILIATE_DISCLOSURE: Record<Locale, string> = {
  pt: 'Como associado da Amazon, eu ganho com compras qualificadas.',
  en: 'As an Amazon Associate I earn from qualifying purchases.',
  es: 'Como afiliado de Amazon, obtengo ingresos por las compras que cumplen los requisitos aplicables.',
}

export const AFFILIATE_CTA_BY_TYPE: Record<AffiliateRecommendationType, Record<Locale, string>> = {
  product: {
    pt: 'Ver na Amazon',
    en: 'View on Amazon',
    es: 'Ver en Amazon',
  },
  search: {
    pt: 'Ver opções na Amazon',
    en: 'Browse options on Amazon',
    es: 'Ver opciones en Amazon',
  },
  category: {
    pt: 'Explorar categoria na Amazon',
    en: 'Browse category on Amazon',
    es: 'Explorar categoría en Amazon',
  },
}

export const AFFILIATE_UI_COPY: Record<
  Locale,
  {
    badge: string
    cta: string
    marketSelectorLabel: string
    whyRecommended: string
    transparencyLinkLabel: string
    intlNotice: string
    defaultSectionTitle: string
    defaultArticleTitle: string
    suggestedSearchesTitle: string
    typeLabels: Record<AffiliateRecommendationType, string>
  }
> = {
  pt: {
    badge: 'Links de afiliado Amazon',
    cta: 'Ver opções na Amazon',
    marketSelectorLabel: 'Loja Amazon',
    whyRecommended: 'Critério técnico',
    transparencyLinkLabel: 'Política de transparência',
    intlNotice:
      'Para mercados fora do Brasil, exibimos a loja internacional Amazon.com. Você pode alterar a loja acima a qualquer momento.',
    defaultSectionTitle: 'Equipamentos compatíveis com este cálculo',
    defaultArticleTitle: 'Equipamentos recomendados para este guia',
    suggestedSearchesTitle: 'Pesquisas sugeridas de equipamentos',
    typeLabels: {
      product: 'Produto específico',
      search: 'Pesquisa contextual',
      category: 'Categoria oficial',
    },
  },
  en: {
    badge: 'Amazon affiliate links',
    cta: 'Browse options on Amazon',
    marketSelectorLabel: 'Amazon store',
    whyRecommended: 'Technical rationale',
    transparencyLinkLabel: 'Transparency policy',
    intlNotice:
      'For visitors outside Brazil, links point to Amazon.com. You can switch the Amazon store above at any time.',
    defaultSectionTitle: 'Compatible hardware for this setup',
    defaultArticleTitle: 'Recommended hardware for this guide',
    suggestedSearchesTitle: 'Suggested hardware searches',
    typeLabels: {
      product: 'Specific product',
      search: 'Contextual search',
      category: 'Official category',
    },
  },
  es: {
    badge: 'Enlaces de afiliado de Amazon',
    cta: 'Ver opciones en Amazon',
    marketSelectorLabel: 'Tienda Amazon',
    whyRecommended: 'Criterio técnico',
    transparencyLinkLabel: 'Política de transparencia',
    intlNotice:
      'Para visitantes fuera de Brasil, los enlaces apuntan a Amazon.com. Puedes cambiar de tienda arriba en cualquier momento.',
    defaultSectionTitle: 'Hardware compatible con este cálculo',
    defaultArticleTitle: 'Equipos recomendados para esta guía',
    suggestedSearchesTitle: 'Búsquedas sugeridas de equipamiento',
    typeLabels: {
      product: 'Producto específico',
      search: 'Búsqueda contextual',
      category: 'Categoría oficial',
    },
  },
}

const ASIN_REGEX = /^[A-Z0-9]{10}$/
const TAG_REGEX = /^[a-zA-Z0-9_-]{3,64}$/

export function isAffiliateMarket(value: unknown): value is AffiliateMarket {
  return value === 'BR' || value === 'US'
}

export function normalizeCountryCode(value: string | null | undefined): string | null {
  if (!value) return null
  const upper = value.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(upper) || upper === 'XX' || upper === 'T1') return null
  return upper
}

/**
 * Resolves the active Amazon market independently of page language:
 * 1. Explicit user manual preference (highest priority)
 * 2. Visitor geolocation country (BR -> amazon.com.br, US & others -> amazon.com)
 * 3. Safe fallback by content locale when geolocation is unavailable (pt -> BR, en/es -> US)
 */
export function resolveAffiliateMarket(params: {
  manualMarket?: string | null
  geoCountry?: string | null
  locale: Locale
  enabledGlobalMarkets?: string[]
}): ResolvedAffiliateMarket {
  const geo = normalizeCountryCode(params.geoCountry)
  const enabledGlobal = new Set(
    (params.enabledGlobalMarkets && params.enabledGlobalMarkets.length > 0
      ? params.enabledGlobalMarkets
      : ['US']
    ).map((c) => c.trim().toUpperCase()),
  )
  enabledGlobal.add('US')

  if (isAffiliateMarket(params.manualMarket)) {
    const market = params.manualMarket
    return {
      market,
      domain: ALLOWED_AMAZON_DOMAINS[market],
      source: 'manual',
      geoCountry: geo,
      isGlobalOneLinkEnabled: market === 'BR' ? true : geo ? enabledGlobal.has(geo) : true,
      isUnconfirmedInternationalMarket:
        market === 'US' && Boolean(geo && geo !== 'US' && geo !== 'BR' && !enabledGlobal.has(geo)),
    }
  }

  if (geo) {
    if (geo === 'BR') {
      return {
        market: 'BR',
        domain: ALLOWED_AMAZON_DOMAINS.BR,
        source: 'geo',
        geoCountry: geo,
        isGlobalOneLinkEnabled: true,
        isUnconfirmedInternationalMarket: false,
      }
    }

    const isGlobalEnabled = enabledGlobal.has(geo)
    return {
      market: 'US',
      domain: ALLOWED_AMAZON_DOMAINS.US,
      source: 'geo',
      geoCountry: geo,
      isGlobalOneLinkEnabled: isGlobalEnabled,
      isUnconfirmedInternationalMarket: !isGlobalEnabled,
    }
  }

  const fallbackMarket: AffiliateMarket = params.locale === 'pt' ? 'BR' : 'US'
  return {
    market: fallbackMarket,
    domain: ALLOWED_AMAZON_DOMAINS[fallbackMarket],
    source: 'locale-fallback',
    geoCountry: null,
    isGlobalOneLinkEnabled: true,
    isUnconfirmedInternationalMarket: false,
  }
}

export function isValidAssociateTag(tag: string | null | undefined): tag is string {
  if (!tag) return false
  return TAG_REGEX.test(tag.trim())
}

/**
 * Validates that a URL is an official HTTPS Amazon URL matching our allowed domains
 * (and optionally matching the exact target market domain).
 */
export function isValidAllowedAmazonUrl(
  rawUrl: string | null | undefined,
  expectedMarket?: AffiliateMarket,
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    if (!ALLOWED_AMAZON_HOSTNAMES.has(host)) return false
    if (expectedMarket && host !== ALLOWED_AMAZON_DOMAINS[expectedMarket]) return false
    if (parsed.username || parsed.password) return false
    return true
  } catch {
    return false
  }
}

/**
 * Builds and validates an official Amazon affiliate link (no opaque redirects).
 * Only publishes recommendations that are active, availability-confirmed, and validated.
 */
export function buildAffiliateLink(params: {
  product: AffiliateProduct
  market: AffiliateMarket
  tags: AffiliateTagsConfig
  enabled?: boolean
}): AffiliateLinkResult {
  const { product, market, tags, enabled = true } = params

  if (!enabled) {
    return { valid: false, reason: 'system_disabled' }
  }

  if (!product.active) {
    return { valid: false, reason: 'inactive_product' }
  }

  if (product.validationStatus !== 'validated') {
    return { valid: false, reason: 'not_validated' }
  }

  if (!product.availabilityConfirmed) {
    return { valid: false, reason: 'availability_unconfirmed' }
  }

  if (!product.markets.includes(market)) {
    return { valid: false, reason: 'market_not_supported' }
  }

  const rawTag = tags[market]?.trim()
  if (!isValidAssociateTag(rawTag)) {
    return { valid: false, reason: 'missing_associate_tag' }
  }

  const domain = ALLOWED_AMAZON_DOMAINS[market]
  const rawAsin = product.asinByMarket?.[market]?.trim().toUpperCase()
  const rawOfficialUrl = product.officialUrls[market]?.trim()

  if (product.recommendationType === 'product' && rawAsin && ASIN_REGEX.test(rawAsin)) {
    const dpUrl = new URL(`https://${domain}/dp/${rawAsin}`)
    dpUrl.searchParams.set('tag', rawTag)
    return {
      valid: true,
      url: dpUrl.toString(),
      associateTag: rawTag,
      market,
      domain,
      partner: 'amazon',
      recommendationType: product.recommendationType,
    }
  }

  if (!isValidAllowedAmazonUrl(rawOfficialUrl, market)) {
    return { valid: false, reason: 'invalid_url' }
  }

  const targetUrl = new URL(rawOfficialUrl!)
  targetUrl.searchParams.set('tag', rawTag)

  return {
    valid: true,
    url: targetUrl.toString(),
    associateTag: rawTag,
    market,
    domain,
    partner: 'amazon',
    recommendationType: product.recommendationType,
  }
}

function matchesCriteria(
  criteria: AffiliateRecommendationCriteria | undefined,
  context: AffiliateContextInput,
): boolean {
  if (!criteria) return true
  if (typeof context.drives === 'number') {
    if (typeof criteria.minDrives === 'number' && context.drives < criteria.minDrives) return false
    if (typeof criteria.maxDrives === 'number' && context.drives > criteria.maxDrives) return false
  }
  if (typeof context.sizeTB === 'number') {
    if (typeof criteria.minSizeTB === 'number' && context.sizeTB < criteria.minSizeTB) return false
    if (typeof criteria.maxSizeTB === 'number' && context.sizeTB > criteria.maxSizeTB) return false
  }
  if (context.raidLevel && Array.isArray(criteria.raidLevels) && criteria.raidLevels.length > 0) {
    const normalized = context.raidLevel.trim().toUpperCase()
    const allowed = criteria.raidLevels.map((l) => l.trim().toUpperCase())
    if (!allowed.includes(normalized)) return false
  }
  if (context.purpose && Array.isArray(criteria.purposes) && criteria.purposes.length > 0) {
    const normalized = context.purpose.trim().toLowerCase()
    const allowed = criteria.purposes.map((p) => p.trim().toLowerCase())
    if (!allowed.includes(normalized)) return false
  }
  return true
}

/**
 * Filters, validates, and ranks contextual affiliate recommendations for a tool or article.
 * Deduplicates by product ID and guarantees only validated links are returned.
 */
export function getContextualAffiliateRecommendations(params: {
  products: AffiliateProduct[]
  market: AffiliateMarket
  locale: Locale
  tags: AffiliateTagsConfig
  context: AffiliateContextInput
  maxItems?: number
  enabled?: boolean
}): ResolvedAffiliateRecommendation[] {
  const { products, market, locale, tags, context, maxItems = 4, enabled = true } = params
  if (!enabled) return []

  const candidates = products
    .filter((product) => {
      if (!product.active || !product.availabilityConfirmed) return false
      if (product.validationStatus !== 'validated') return false
      if (product.languages && product.languages.length > 0 && !product.languages.includes(locale)) {
        return false
      }
      if (
        context.recommendationTypes &&
        context.recommendationTypes.length > 0 &&
        !context.recommendationTypes.includes(product.recommendationType)
      ) {
        return false
      }

      if (context.toolId) {
        if (!product.relatedTools?.includes(context.toolId)) return false
      } else if (context.articleSlug || context.categorySlug) {
        const matchesSlug = Boolean(
          context.articleSlug && product.relatedArticleSlugs?.includes(context.articleSlug),
        )
        const matchesCategory = Boolean(
          context.categorySlug && product.relatedCategories?.includes(context.categorySlug),
        )
        if (!matchesSlug && !matchesCategory) return false
      }

      if (!matchesCriteria(product.criteria, context)) return false
      return true
    })
    .sort((a, b) => a.priority - b.priority)

  const seenIds = new Set<string>()
  const resolved: ResolvedAffiliateRecommendation[] = []

  for (const product of candidates) {
    if (seenIds.has(product.id)) continue
    const link = buildAffiliateLink({ product, market, tags, enabled })
    if (!link.valid) continue
    seenIds.add(product.id)
    resolved.push({
      product,
      link,
      title: product.name[locale] || product.name.pt,
      description: product.description[locale] || product.description.pt,
      technicalJustification:
        product.technicalJustification[locale] || product.technicalJustification.pt,
      ctaLabel: AFFILIATE_CTA_BY_TYPE[product.recommendationType][locale],
      recommendationType: product.recommendationType,
    })
    if (resolved.length >= maxItems) break
  }

  return resolved
}

export function getContextualSectionTitle(params: {
  locale: Locale
  categorySlug?: string
  toolId?: string
  mode: 'single' | 'list' | 'tool-result' | 'article' | 'suggested-searches'
}): string {
  const { locale, categorySlug, toolId, mode } = params

  if (mode === 'suggested-searches') {
    if (toolId === 'nas-raid') {
      return locale === 'en'
        ? 'Hardware to build your NAS'
        : locale === 'es'
          ? 'Equipos para montar tu NAS'
          : 'Equipamentos para montar seu NAS'
    }
    return AFFILIATE_UI_COPY[locale].suggestedSearchesTitle
  }

  if (categorySlug === 'homelab-self-hosting-nas') {
    return locale === 'en'
      ? 'Options to build your HomeLab'
      : locale === 'es'
        ? 'Opciones para montar tu HomeLab'
        : 'Opções para montar seu HomeLab'
  }

  if (categorySlug === 'automacao-residencial-local-sem-nuvem') {
    return locale === 'en'
      ? 'Hardware to implement this smart home guide'
      : locale === 'es'
        ? 'Equipos para implementar esta guía de domótica'
        : 'Equipamentos para implementar este tutorial'
  }

  if (categorySlug === 'seguranca-digital-pratica') {
    return locale === 'en'
      ? 'Recommended security hardware'
      : locale === 'es'
        ? 'Hardware de seguridad recomendado'
        : 'Equipamentos recomendados de segurança'
  }

  return mode === 'article'
    ? AFFILIATE_UI_COPY[locale].defaultArticleTitle
    : AFFILIATE_UI_COPY[locale].defaultSectionTitle
}
