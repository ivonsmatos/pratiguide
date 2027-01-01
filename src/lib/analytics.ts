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

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void
    }
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

/**
 * Only fixed metadata is accepted; never send inputs or generated results.
 */
export function trackEvent(
  eventName: ToolEvent,
  data: EventData,
): void {
  if (typeof window === 'undefined') return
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
      window.dataLayer ??= []
      window.dataLayer.push({ event: eventName, ...eventData })
    } else if (process.env.NEXT_PUBLIC_GA4_ID?.trim()) {
      window.gtag?.('event', eventName, eventData)
    }
  } catch {
    // A failed provider must not affect the UI.
  }
}
