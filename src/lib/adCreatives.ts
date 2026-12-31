import type { AdPosition } from '@/collections/Ads'
import type { Locale } from '@/lib/site'

export type CreativeSource = {
  media?: string
  src: string
  width: number
  height: number
}

export type ResponsiveCreativePlan = {
  sources: CreativeSource[]
  fallback: CreativeSource
}

const KNOWN_SETS = [
  'scaledata',
  'ecomed',
  'estoquecond-fornecedores',
  'estoquecond-sindicos',
  'anuncie-pratiguide-pt',
  'anuncie-pratiguide-en',
  'anuncie-pratiguide-es',
] as const

type CreativeSet = (typeof KNOWN_SETS)[number]

// Excluded creatives with known Canva visual defects (never serve in production)
const EXCLUDED_FILES = new Set<string>([
  'estoquecond-fornecedores-160x600.png',
  'anuncie-pratiguide-en-300x100.png',
])

function makeAsset(set: CreativeSet, w: number, h: number, fallbackW?: number, fallbackH?: number): CreativeSource {
  const filename = `${set}-${w}x${h}.png`
  if (EXCLUDED_FILES.has(filename) && fallbackW && fallbackH) {
    return {
      src: `/ads/${set}-${fallbackW}x${fallbackH}.png`,
      width: fallbackW,
      height: fallbackH,
    }
  }
  return {
    src: `/ads/${filename}`,
    width: w,
    height: h,
  }
}

export function detectCreativeSet(imageUrl?: string): CreativeSet | null {
  if (!imageUrl || !imageUrl.startsWith('/ads/')) return null
  const basename = imageUrl.slice('/ads/'.length)
  for (const set of KNOWN_SETS) {
    if (basename.startsWith(`${set}-`) && basename.endsWith('.png')) {
      return set
    }
  }
  return null
}

export function getResponsiveCreativePlan(
  position: AdPosition,
  imageUrl?: string,
): ResponsiveCreativePlan | null {
  const set = detectCreativeSet(imageUrl)
  if (!set) return null

  // A1, A2, A6, A7: Home leaderboards
  if (
    position === 'home-top' ||
    position === 'home-mid-1' ||
    position === 'home-mid-2' ||
    position === 'home-bottom'
  ) {
    const mobile300 = makeAsset(set, 300, 100, 300, 200)
    const fallback300 = makeAsset(set, 300, 50)
    return {
      sources: [
        { media: '(min-width: 1024px)', ...makeAsset(set, 970, 90) },
        { media: '(min-width: 768px)', ...makeAsset(set, 728, 90) },
        { media: '(min-width: 500px)', ...makeAsset(set, 468, 60) },
        { media: '(min-width: 340px)', ...mobile300 },
      ],
      fallback: fallback300,
    }
  }

  // A3: Sidebar rectangle (Home & Articles)
  if (position === 'sidebar-top') {
    return {
      sources: [
        { media: '(min-width: 1200px)', ...makeAsset(set, 300, 250) },
        { media: '(min-width: 992px)', ...makeAsset(set, 250, 250) },
        { media: '(min-width: 360px)', ...makeAsset(set, 300, 250) },
      ],
      fallback: makeAsset(set, 300, 200),
    }
  }

  // A4: Sidebar skyscraper (Articles)
  if (position === 'sidebar-bottom') {
    const narrowSky = makeAsset(set, 160, 600, 300, 600)
    return {
      sources: [
        { media: '(min-width: 1200px)', ...makeAsset(set, 300, 600) },
        { media: '(min-width: 992px)', ...narrowSky },
      ],
      fallback: makeAsset(set, 300, 250),
    }
  }

  // A5: Article mid-content
  if (position === 'article-in-content') {
    return {
      sources: [
        { media: '(min-width: 768px)', ...makeAsset(set, 728, 90) },
        { media: '(min-width: 500px)', ...makeAsset(set, 468, 60) },
      ],
      fallback: makeAsset(set, 300, 250),
    }
  }

  // A8: Article end
  const mobileEnd = makeAsset(set, 300, 100, 300, 200)
  return {
    sources: [
      { media: '(min-width: 768px)', ...makeAsset(set, 728, 90) },
      { media: '(min-width: 500px)', ...makeAsset(set, 468, 60) },
      { media: '(min-width: 340px)', ...mobileEnd },
    ],
    fallback: makeAsset(set, 300, 250),
  }
}

const POSITION_CAMPAIGN_PREFIX: Record<AdPosition, string> = {
  'home-top': 'a1-home-topo',
  'home-mid-1': 'a2-home-secoes',
  'sidebar-top': 'a3-sidebar',
  'sidebar-bottom': 'a4-sidebar-sky',
  'article-in-content': 'a5-artigo-meio',
  'home-mid-2': 'a6-home-editorias',
  'home-bottom': 'a7-home-inferior',
  'article-end': 'a8-artigo-final',
}

export function buildAdHrefWithUtm(rawUrl: string, position: AdPosition, locale: Locale): string {
  try {
    const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://pratiguide.com'
    const parsed = new URL(rawUrl, base)
    const internalHosts = new Set([new URL(base).hostname, 'pratiguide.com', 'www.pratiguide.com'])
    if (internalHosts.has(parsed.hostname)) {
      for (const key of [...parsed.searchParams.keys()]) {
        if (key.toLowerCase().startsWith('utm_')) parsed.searchParams.delete(key)
      }
      return rawUrl.startsWith('/') && !rawUrl.startsWith('//')
        ? `${parsed.pathname}${parsed.search}${parsed.hash}`
        : parsed.toString()
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) return rawUrl
    if (!parsed.searchParams.has('utm_source')) {
      parsed.searchParams.set('utm_source', 'pratiguide')
    }
    if (!parsed.searchParams.has('utm_medium')) {
      parsed.searchParams.set('utm_medium', 'banner')
    }
    if (!parsed.searchParams.has('utm_campaign')) {
      parsed.searchParams.set('utm_campaign', `${POSITION_CAMPAIGN_PREFIX[position]}-${locale}`)
    }
    return parsed.toString()
  } catch {
    return rawUrl
  }
}
