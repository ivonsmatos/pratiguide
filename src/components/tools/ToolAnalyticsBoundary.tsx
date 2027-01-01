'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import type { Locale } from '@/lib/site'

type Props = {
  toolId: string
  locale: Locale
  category: string
  children: ReactNode
}

export function ToolAnalyticsBoundary({ toolId, locale, category, children }: Props) {
  const viewedRef = useRef(false)
  const startedRef = useRef(false)
  const completedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!viewedRef.current) {
      viewedRef.current = true
      trackEvent('tool_view', {
        tool_id: toolId,
        locale,
        category,
      })
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [toolId, locale, category])

  const handleInteraction = () => {
    if (!startedRef.current) {
      startedRef.current = true
      trackEvent('tool_started', {
        tool_id: toolId,
        locale,
      })
    }
    if (!completedRef.current) {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true
          trackEvent('tool_completed', {
            tool_id: toolId,
            locale,
          })
        }
      }, 700)
    }
  }

  return (
    <div
      onChangeCapture={handleInteraction}
      onInputCapture={handleInteraction}
      onClickCapture={(e) => {
        const target = e.target as HTMLElement | null
        if (target?.closest('button, input, select')) {
          handleInteraction()
        }
      }}
    >
      {children}
    </div>
  )
}
