import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { AdPosition } from '@/collections/Ads'
import type { Locale } from '@/lib/site'

export type ActiveAd = {
  id: string | number
  name: string
  position: AdPosition
  creativeType: 'image' | 'html'
  desktopImageUrl?: string
  mobileImageUrl?: string
  altText: string
  linkUrl?: string
  htmlCode?: string
  openInNewTab: boolean
  showLabel: boolean
  startsAt: string
  endsAt?: string | null
}

function resolveMediaUrl(media: unknown): string | undefined {
  if (!media || typeof media !== 'object') return undefined
  const url = (media as { url?: unknown }).url
  return typeof url === 'string' && url.trim() ? url.trim() : undefined
}

function hasRenderableCreative(ad: ActiveAd): boolean {
  if (ad.creativeType === 'html') {
    return Boolean(ad.htmlCode && ad.htmlCode.trim().length > 0)
  }
  return Boolean(ad.desktopImageUrl || ad.mobileImageUrl)
}

export async function getActiveAdsForPositions(
  locale: Locale,
  positions: AdPosition[],
): Promise<Partial<Record<AdPosition, ActiveAd>>> {
  if (!positions.length) return {}

  try {
    const payload = await getPayload({ config: configPromise })
    const nowIso = new Date().toISOString()

    const result = await payload.find({
      collection: 'ads',
      where: {
        and: [
          { active: { equals: true } },
          { position: { in: positions } },
          { locale: { in: ['all', locale] } },
          { startsAt: { less_than_equal: nowIso } },
          {
            or: [
              { endsAt: { exists: false } },
              { endsAt: { equals: null } },
              { endsAt: { greater_than_equal: nowIso } },
            ],
          },
        ],
      },
      sort: '-priority',
      depth: 1,
      limit: 50,
      pagination: false,
      overrideAccess: true,
    })

    const map: Partial<Record<AdPosition, ActiveAd>> = {}
    for (const raw of result.docs) {
      const doc = raw as unknown as Record<string, unknown>
      const pos = String(doc.position ?? '') as AdPosition
      if (!positions.includes(pos) || map[pos]) continue

      const creativeType = doc.creativeType === 'html' ? 'html' : 'image'
      const desktopImageUrl =
        resolveMediaUrl(doc.desktopImage) ??
        (typeof doc.imageUrl === 'string' && doc.imageUrl.trim() ? doc.imageUrl.trim() : undefined)
      const mobileImageUrl =
        resolveMediaUrl(doc.mobileImage) ??
        (typeof doc.mobileImageUrl === 'string' && doc.mobileImageUrl.trim()
          ? doc.mobileImageUrl.trim()
          : undefined)
      const ad: ActiveAd = {
        id: doc.id as string | number,
        name: String(doc.name ?? 'Publicidade'),
        position: pos,
        creativeType,
        desktopImageUrl,
        mobileImageUrl,
        altText:
          typeof doc.altText === 'string' && doc.altText.trim()
            ? doc.altText.trim()
            : String(doc.name ?? 'Publicidade'),
        linkUrl: typeof doc.linkUrl === 'string' && doc.linkUrl.trim() ? doc.linkUrl.trim() : undefined,
        htmlCode: typeof doc.htmlCode === 'string' ? doc.htmlCode : undefined,
        openInNewTab: doc.openInNewTab !== false,
        showLabel: doc.showLabel !== false,
        startsAt: String(doc.startsAt ?? nowIso),
        endsAt: typeof doc.endsAt === 'string' ? doc.endsAt : null,
      }

      if (hasRenderableCreative(ad)) {
        map[pos] = ad
      }
    }

    return map
  } catch {
    return {}
  }
}
