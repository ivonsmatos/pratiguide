'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '@/lib/site'

const LOCALE_MAP: Record<Locale, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
}

export function HeaderDate({
  locale,
  fallback,
}: {
  locale: Locale
  fallback: string
}) {
  const [label, setLabel] = useState(fallback)

  useEffect(() => {
    try {
      const formatted = new Intl.DateTimeFormat(LOCALE_MAP[locale], {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date())
      setLabel(formatted)
    } catch {
      // keep fallback
    }
  }, [locale])

  return <span suppressHydrationWarning>{label}</span>
}
