'use client'

import { useEffect, useState, type ReactNode } from 'react'

type Props = {
  startsAt: string
  endsAt?: string | null
  children: ReactNode
}

function isWithinSchedule(startsAt: string, endsAt?: string | null): boolean {
  const now = Date.now()
  const startMs = Date.parse(startsAt)
  if (!Number.isNaN(startMs) && now < startMs) return false
  if (endsAt) {
    const endMs = Date.parse(endsAt)
    if (!Number.isNaN(endMs) && now > endMs) return false
  }
  return true
}

export function AdScheduleGuard({ startsAt, endsAt, children }: Props) {
  const [visible, setVisible] = useState<boolean>(() => isWithinSchedule(startsAt, endsAt))

  useEffect(() => {
    const update = () => setVisible(isWithinSchedule(startsAt, endsAt))
    update()

    const timers: number[] = []
    const now = Date.now()
    const startMs = Date.parse(startsAt)
    if (!Number.isNaN(startMs) && startMs > now && startMs - now < 2147483647) {
      timers.push(window.setTimeout(update, startMs - now + 250))
    }
    if (endsAt) {
      const endMs = Date.parse(endsAt)
      if (!Number.isNaN(endMs) && endMs > now && endMs - now < 2147483647) {
        timers.push(window.setTimeout(update, endMs - now + 250))
      }
    }

    return () => {
      for (const id of timers) window.clearTimeout(id)
    }
  }, [startsAt, endsAt])

  if (!visible) return null
  return <>{children}</>
}
