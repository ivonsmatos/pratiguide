declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void
    }
    dataLayer?: Array<Record<string, unknown>>
  }
}

/**
 * Lightweight client analytics helper (zero personal data).
 * Fires Umami events when window.umami is available and falls back safely to a no-op
 * when Umami is not yet installed.
 */
export function trackEvent(
  eventName: string,
  eventData?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return
  try {
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(eventName, eventData)
    }
  } catch {
    // Never break UI interactions if analytics script is blocked or absent.
  }
}
