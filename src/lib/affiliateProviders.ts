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

export interface StandardizedAffiliateProviderAdapter {
  readonly definition: AffiliateProviderDefinition
  isActive(): boolean
  validateDestinationUrl(url: string): boolean
  buildLink(params: {
    product: AffiliateProduct
    market: AffiliateMarket
    tags: AffiliateTagsConfig
    enabled?: boolean
  }): { valid: boolean; url?: string; reason?: string; destinationDomain?: string }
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
    status: 'planned',
    allowedDomains: ['www.mercadolivre.com.br', 'mercadolivre.com'],
    supportedMarkets: ['BR'],
    requiresApprovalBeforeActivation: true,
    notes: 'Prepared for future BR expansion. Disabled until credentials and approval.',
  },
  {
    id: 'aliexpress',
    name: 'AliExpress Portals',
    status: 'planned',
    allowedDomains: ['www.aliexpress.com', 'pt.aliexpress.com'],
    supportedMarkets: ['BR', 'US'],
    requiresApprovalBeforeActivation: true,
    notes: 'Prepared for future hardware/SBC expansion. Disabled.',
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

export class AffiliateProviderRegistry {
  private readonly adapters = new Map<AffiliateProviderId, StandardizedAffiliateProviderAdapter>()

  constructor() {
    for (const def of AFFILIATE_PROVIDER_CATALOG) {
      if (def.id === 'amazon') {
        this.adapters.set('amazon', new AmazonProviderAdapter())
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
