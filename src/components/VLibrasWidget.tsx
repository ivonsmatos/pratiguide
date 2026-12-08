'use client'

import { useEffect } from 'react'

declare global {
  interface Window {
    VLibras?: {
      Widget: new (url: string) => unknown
    }
    __pratiguideVlibrasInit?: boolean
  }
}

export function VLibrasWidget() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (window.__pratiguideVlibrasInit) return
    window.__pratiguideVlibrasInit = true

    let root = document.querySelector<HTMLDivElement>('[data-vlibras-root="true"]')
    if (!root) {
      root = document.createElement('div')
      root.setAttribute('data-vlibras-root', 'true')
      root.setAttribute('vw', '')
      root.className = 'enabled'
      root.innerHTML =
        '<div vw-access-button="" class="active"></div><div vw-plugin-wrapper=""><div class="vw-plugin-top-wrapper"></div></div>'
      document.body.appendChild(root)
    }

    const initWidget = () => {
      try {
        if (window.VLibras?.Widget) {
          new window.VLibras.Widget('https://vlibras.gov.br/app')
        }
      } catch {
        // Ignore third-party widget initialization errors
      }
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-vlibras-script="true"]')
    if (existingScript) {
      initWidget()
      return
    }

    const script = document.createElement('script')
    script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js'
    script.async = true
    script.setAttribute('data-vlibras-script', 'true')
    script.addEventListener('load', initWidget, { once: true })
    document.body.appendChild(script)
  }, [])

  return null
}
