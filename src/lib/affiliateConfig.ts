import type { AffiliateMarket, AffiliateRuntimeConfig } from '@/lib/affiliates'

export type MarketCreatorsApiServerCredentials = {
  enabled: boolean
  credentialId?: string
  credentialSecret?: string
  credentialVersion?: string
}

export type AffiliateServerConfig = AffiliateRuntimeConfig & {
  creatorsApiCredentials: Record<AffiliateMarket, MarketCreatorsApiServerCredentials>
}

function parseBooleanEnv(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === '') return defaultValue
  const normalized = value.trim().toLowerCase()
  return normalized === 'true' || normalized === '1' || normalized === 'yes'
}

/**
 * Full server-only configuration including private Creators API credentials.
 * NEVER pass this object to client components.
 */
export function getAffiliateServerConfig(): AffiliateServerConfig {
  const enabled = parseBooleanEnv(process.env.AMAZON_AFFILIATE_ENABLED, true)
  const brTag = process.env.AMAZON_ASSOCIATE_TAG_BR?.trim() || undefined
  const usTag = process.env.AMAZON_ASSOCIATE_TAG_US?.trim() || undefined
  const rawGlobalMarkets = process.env.AMAZON_ENABLED_GLOBAL_MARKETS?.trim() || 'US'
  const enabledGlobalMarkets = rawGlobalMarkets
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z]{2}$/.test(code))

  const brApiEnabled = parseBooleanEnv(process.env.AMAZON_CREATORS_API_ENABLED_BR, false)
  const usApiEnabled = parseBooleanEnv(process.env.AMAZON_CREATORS_API_ENABLED_US, false)

  return {
    enabled,
    tags: {
      ...(brTag ? { BR: brTag } : {}),
      ...(usTag ? { US: usTag } : {}),
    },
    enabledGlobalMarkets: enabledGlobalMarkets.length > 0 ? enabledGlobalMarkets : ['US'],
    creatorsApiEnabled: {
      BR: brApiEnabled,
      US: usApiEnabled,
    },
    creatorsApiCredentials: {
      BR: {
        enabled: brApiEnabled,
        credentialId: process.env.AMAZON_CREDENTIAL_ID_BR?.trim() || undefined,
        credentialSecret: process.env.AMAZON_CREDENTIAL_SECRET_BR?.trim() || undefined,
        credentialVersion: process.env.AMAZON_CREDENTIAL_VERSION_BR?.trim() || undefined,
      },
      US: {
        enabled: usApiEnabled,
        credentialId: process.env.AMAZON_CREDENTIAL_ID_US?.trim() || undefined,
        credentialSecret: process.env.AMAZON_CREDENTIAL_SECRET_US?.trim() || undefined,
        credentialVersion: process.env.AMAZON_CREDENTIAL_VERSION_US?.trim() || undefined,
      },
    },
  }
}

/**
 * Safe public runtime configuration for Client Components.
 * Exposes ONLY public associate tags and feature flags; zero secrets.
 */
export function getAffiliateRuntimeConfig(): AffiliateRuntimeConfig {
  const full = getAffiliateServerConfig()
  return {
    enabled: full.enabled,
    tags: full.tags,
    enabledGlobalMarkets: full.enabledGlobalMarkets,
    creatorsApiEnabled: full.creatorsApiEnabled,
  }
}

/**
 * Reads visitor country code from existing edge geolocation headers (Cloudflare / Vercel)
 * without storing, persisting, or logging IP addresses.
 */
export function detectVisitorCountryFromHeaders(
  headerGetter: { get(name: string): string | null } | null | undefined,
): string | null {
  if (!headerGetter) return null
  const raw =
    headerGetter.get('cf-ipcountry') ??
    headerGetter.get('x-vercel-ip-country') ??
    null
  if (!raw) return null
  const normalized = raw.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(normalized) || normalized === 'XX' || normalized === 'T1') {
    return null
  }
  return normalized
}
