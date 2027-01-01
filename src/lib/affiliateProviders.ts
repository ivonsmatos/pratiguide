import type { AffiliateMarket, AffiliateProduct, AffiliateTagsConfig } from './affiliates.ts'
import { buildAffiliateLink } from './affiliates.ts'

export type AffiliateProviderId =
  | 'amazon'
  | 'mercadolivre'
  | 'aliexpress'
  | 'shopee'
  | 'awin'
  | 'impact'
  | 'cj_affiliate'
  | 'hosting_direct'
  | 'vpn_direct'
  | 'saas_direct'
  | 'digital_courses'
  | 'direct_partner'

export type AffiliateProviderStatus = 'active' | 'inactive' | 'planned'

export interface AffiliateProviderDefinition {
  id: AffiliateProviderId
  name: string
  status: AffiliateProviderStatus
  allowedDomains: string[]
  supportedMarkets: string[]
  requiresApprovalBeforeActivation: boolean
  notes: string
}

export interface AffiliateProviderCapabilities {
  officialLinkGeneration: boolean
  manualLinkImport: boolean
  productSearch: boolean
  productDetails: boolean
  priceSync: boolean
  availabilitySync: boolean
  financialReports: boolean
}

export interface StandardizedAffiliateProviderAdapter {
  readonly definition: AffiliateProviderDefinition
  readonly capabilities: AffiliateProviderCapabilities
  isActive(): boolean
  validateDestinationUrl(url: string): boolean
  buildLink(params: {
    product: AffiliateProduct
    market: AffiliateMarket
    tags: AffiliateTagsConfig
    enabled?: boolean
  }): { valid: boolean; url?: string; reason?: string; destinationDomain?: string }
}

/** Default capabilities: nothing enabled until a provider declares otherwise. */
const NO_CAPABILITIES: AffiliateProviderCapabilities = {
  officialLinkGeneration: false,
  manualLinkImport: false,
  productSearch: false,
  productDetails: false,
  priceSync: false,
  availabilitySync: false,
  financialReports: false,
}

/**
 * Registry of supported and future affiliate providers.
 * CRITICAL: Only 'amazon' is active. All other providers remain 'planned' / inactive
 * until explicit authorization, credentials, and commercial policy validation.
 */
export const AFFILIATE_PROVIDER_CATALOG: ReadonlyArray<AffiliateProviderDefinition> = [
  {
    id: 'amazon',
    name: 'Amazon Associates',
    status: 'active',
    allowedDomains: ['www.amazon.com.br', 'www.amazon.com'],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: false,
    notes: 'Active in Mode 1 (without API). Mode 2 (Creators API) ready and disabled.',
  },
  {
    id: 'mercadolivre',
    name: 'Mercado Livre Afiliados',
    status: 'active',
    allowedDomains: ['www.mercadolivre.com.br', 'mercadolivre.com.br', 'mercadolivre.com', 'meli.la'],
    supportedMarkets: ['BR'],
    requiresApprovalBeforeActivation: false,
    notes: 'Manual-assisted mode (BR). Official pre-generated links only; APIs unavailable per official docs. Never fabricate links.',
  },
  {
    id: 'aliexpress',
    name: 'AliExpress Portals',
    status: 'active',
    allowedDomains: ['www.aliexpress.com', 'pt.aliexpress.com', 's.click.aliexpress.com'],
    supportedMarkets: ['BR'],
    requiresApprovalBeforeActivation: false,
    notes: 'Mode 1 (no API): official pre-generated links only (s.click.aliexpress.com). API pending approval. Links validated for BR market only.',
  },
  {
    id: 'shopee',
    name: 'Shopee Affiliate Program',
    status: 'planned',
    allowedDomains: ['shopee.com.br'],
    supportedMarkets: ['BR'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until credentials and validation.',
  },
  {
    id: 'awin',
    name: 'Awin Network',
    status: 'planned',
    allowedDomains: ['www.awin1.com'],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until advertiser approval.',
  },
  {
    id: 'impact',
    name: 'Impact.com',
    status: 'planned',
    allowedDomains: ['impact.com'],
    supportedMarkets: ['US', 'BR'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until SaaS/hosting campaign approval.',
  },
  {
    id: 'cj_affiliate',
    name: 'CJ Affiliate',
    status: 'planned',
    allowedDomains: ['www.anrdoezrs.net', 'www.tkqlhce.com'],
    supportedMarkets: ['US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until account approval.',
  },
  {
    id: 'hosting_direct',
    name: 'Direct Hosting Programs',
    status: 'planned',
    allowedDomains: [],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Prepared for VPS/cloud hosting tutorials. Disabled.',
  },
  {
    id: 'vpn_direct',
    name: 'Direct VPN Programs',
    status: 'planned',
    allowedDomains: [],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Prepared for digital security tutorials. Disabled.',
  },
  {
    id: 'saas_direct',
    name: 'SaaS & Software Affiliates',
    status: 'planned',
    allowedDomains: [],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Prepared for software and productivity tools. Disabled.',
  },
  {
    id: 'digital_courses',
    name: 'Digital Courses & Education',
    status: 'planned',
    allowedDomains: [],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until partner validation.',
  },
  {
    id: 'direct_partner',
    name: 'Direct Commercial Partners',
    status: 'planned',
    allowedDomains: [],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Disabled until contract validation.',
  },
]

export class AmazonProviderAdapter implements StandardizedAffiliateProviderAdapter {
  readonly definition = AFFILIATE_PROVIDER_CATALOG.find((p) => p.id === 'amazon')!
  readonly capabilities: AffiliateProviderCapabilities = {
    officialLinkGeneration: true, // deterministic /dp/<ASIN> and /s?k= with tag
    manualLinkImport: true,
    productSearch: false, // only via Creators API (disabled)
    productDetails: false,
    priceSync: false,
    availabilitySync: false,
    financialReports: true, // via official CSV import
  }

  isActive(): boolean {
    return this.definition.status === 'active'
  }

  validateDestinationUrl(url: string): boolean {
    try {
      const parsed = new URL(url)
      return parsed.protocol === 'https:' && this.definition.allowedDomains.includes(parsed.hostname.toLowerCase())
    } catch {
      return false
    }
  }

  buildLink(params: {
    product: AffiliateProduct
    market: AffiliateMarket
    tags: AffiliateTagsConfig
    enabled?: boolean
  }) {
    const res = buildAffiliateLink(params)
    if (!res.valid) return { valid: false, reason: res.reason }
    return { valid: true, url: res.url, destinationDomain: res.domain }
  }
}

export class InactiveFutureProviderAdapter implements StandardizedAffiliateProviderAdapter {
  readonly definition: AffiliateProviderDefinition
  readonly capabilities: AffiliateProviderCapabilities = NO_CAPABILITIES

  constructor(definition: AffiliateProviderDefinition) {
    this.definition = definition
  }

  isActive(): boolean {
    return false
  }

  validateDestinationUrl(): boolean {
    return false
  }

  buildLink() {
    return { valid: false, reason: `provider_${this.definition.id}_not_active` }
  }
}

/**
 * Provider that serves ONLY pre-generated official affiliate links (AliExpress, Mercado Livre).
 * Never fabricates links from tracking IDs: a link is valid only if it was officially generated
 * and its destination host is on the provider allowlist. Compliance-critical.
 */
export class OfficialLinkProviderAdapter implements StandardizedAffiliateProviderAdapter {
  readonly definition: AffiliateProviderDefinition
  readonly capabilities: AffiliateProviderCapabilities

  constructor(definition: AffiliateProviderDefinition) {
    this.definition = definition
    this.capabilities = {
      officialLinkGeneration: false, // links are generated externally in official panels
      manualLinkImport: true,
      productSearch: false,
      productDetails: false,
      priceSync: false,
      availabilitySync: false,
      financialReports: true, // via official CSV import when available
    }
  }

  isActive(): boolean {
    return this.definition.status === 'active'
  }

  validateDestinationUrl(url: string): boolean {
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'https:') return false
      if (parsed.username || parsed.password) return false
      return this.definition.allowedDomains.includes(parsed.hostname.toLowerCase())
    } catch {
      return false
    }
  }

  /**
   * Returns the pre-generated official affiliate URL as-is (after allowlist validation).
   * Does NOT append or fabricate tracking parameters — the official link already carries them.
   */
  buildLink(params: {
    product: AffiliateProduct
    market: AffiliateMarket
    tags: AffiliateTagsConfig
    enabled?: boolean
  }) {
    if (params.enabled === false) return { valid: false, reason: 'system_disabled' }
    if (!this.isActive()) return { valid: false, reason: `provider_${this.definition.id}_not_active` }
    if (!params.product.active) return { valid: false, reason: 'inactive_product' }
    if (params.product.validationStatus !== 'validated') return { valid: false, reason: 'not_validated' }
    if (!this.definition.supportedMarkets.includes(params.market)) {
      return { valid: false, reason: 'market_not_supported' }
    }
    const officialUrl = params.product.officialUrls?.[params.market]?.trim()
    if (!officialUrl || !this.validateDestinationUrl(officialUrl)) {
      return { valid: false, reason: 'invalid_url' }
    }
    let domain = ''
    try {
      domain = new URL(officialUrl).hostname.toLowerCase()
    } catch {
      return { valid: false, reason: 'invalid_url' }
    }
    return { valid: true, url: officialUrl, destinationDomain: domain }
  }
}

export class AffiliateProviderRegistry {
  private readonly adapters = new Map<AffiliateProviderId, StandardizedAffiliateProviderAdapter>()

  constructor() {
    for (const def of AFFILIATE_PROVIDER_CATALOG) {
      if (def.id === 'amazon') {
        this.adapters.set('amazon', new AmazonProviderAdapter())
      } else if ((def.id === 'aliexpress' || def.id === 'mercadolivre') && def.status === 'active') {
        this.adapters.set(def.id, new OfficialLinkProviderAdapter(def))
      } else {
        this.adapters.set(def.id, new InactiveFutureProviderAdapter(def))
      }
    }
  }

  get(id: AffiliateProviderId): StandardizedAffiliateProviderAdapter | undefined {
    return this.adapters.get(id)
  }

  listAll(): AffiliateProviderDefinition[] {
    return Array.from(this.adapters.values()).map((a) => a.definition)
  }

  listActive(): AffiliateProviderDefinition[] {
    return Array.from(this.adapters.values())
      .filter((a) => a.isActive())
      .map((a) => a.definition)
  }
}

export const affiliateProviderRegistry = new AffiliateProviderRegistry()
