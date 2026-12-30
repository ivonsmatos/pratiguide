import type { ActiveAd } from '@/lib/ads'
import { buildAdHrefWithUtm, getResponsiveCreativePlan } from '@/lib/adCreatives'
import type { Locale } from '@/lib/site'
import { AdScheduleGuard } from '@/components/AdScheduleGuard'

type Props = {
  ad?: ActiveAd | null
  locale: Locale
  variant?: 'leaderboard' | 'sidebar-rect' | 'sidebar-tall' | 'in-article'
}

const AD_LABELS: Record<Locale, string> = {
  pt: 'Publicidade',
  en: 'Advertising',
  es: 'Publicidad',
}

export function AdSlot({ ad, locale, variant = 'leaderboard' }: Props) {
  if (!ad) return null

  const label = AD_LABELS[locale] ?? AD_LABELS.pt
  const desktopSrc = ad.desktopImageUrl || ad.mobileImageUrl
  const mobileSrc = ad.mobileImageUrl || ad.desktopImageUrl

  if (ad.creativeType === 'image' && !desktopSrc) return null
  if (ad.creativeType === 'html' && (!ad.htmlCode || !ad.htmlCode.trim())) return null

  const isAboveTheFold = ad.position === 'home-top'
  const responsivePlan =
    ad.creativeType === 'image' ? getResponsiveCreativePlan(ad.position, desktopSrc) : null

  const creative =
    ad.creativeType === 'html' ? (
      <div
        className="nxp-ad-html"
        dangerouslySetInnerHTML={{ __html: ad.htmlCode ?? '' }}
      />
    ) : responsivePlan ? (
      <picture className="nxp-ad-picture">
        {responsivePlan.sources.map((srcItem) => (
          <source
            key={`${srcItem.media}-${srcItem.src}`}
            media={srcItem.media}
            srcSet={srcItem.src}
            width={srcItem.width}
            height={srcItem.height}
          />
        ))}
        <img
          src={responsivePlan.fallback.src}
          alt={ad.altText}
          width={responsivePlan.fallback.width}
          height={responsivePlan.fallback.height}
          loading={isAboveTheFold ? 'eager' : 'lazy'}
          decoding="async"
          className="nxp-ad-img"
        />
      </picture>
    ) : (
      <picture className="nxp-ad-picture">
        {mobileSrc && mobileSrc !== desktopSrc ? (
          <source media="(max-width: 767px)" srcSet={mobileSrc} />
        ) : null}
        <img
          src={desktopSrc}
          alt={ad.altText}
          loading={isAboveTheFold ? 'eager' : 'lazy'}
          decoding="async"
          className="nxp-ad-img"
        />
      </picture>
    )

  const finalHref =
    ad.creativeType === 'image' && ad.linkUrl
      ? buildAdHrefWithUtm(ad.linkUrl, ad.position, locale)
      : undefined

  return (
    <AdScheduleGuard startsAt={ad.startsAt} endsAt={ad.endsAt}>
      <aside
        className={`nxp-ad-slot nxp-ad-${variant}`}
        aria-label={label}
        data-ad-position={ad.position}
      >
        {ad.showLabel ? <span className="nxp-ad-label">{label}</span> : null}
        <div className="nxp-ad-frame">
          {finalHref ? (
            <a
              href={finalHref}
              target={ad.openInNewTab ? '_blank' : undefined}
              rel="sponsored nofollow noopener noreferrer"
              className="nxp-ad-link"
            >
              {creative}
            </a>
          ) : (
            creative
          )}
        </div>
      </aside>
    </AdScheduleGuard>
  )
}
