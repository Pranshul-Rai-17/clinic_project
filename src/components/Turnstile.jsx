import { useEffect, useRef } from 'react'

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const FULL_WIDTH = 300 // the narrowest space Cloudflare's normal widget fits in

let loading = null

/** Loads Cloudflare's script once. A failed load can be tried again on the next visit. */
function loadTurnstile() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : script.onerror())
    script.onerror = () => {
      script.remove()
      loading = null
      reject(new Error('Turnstile did not load'))
    }
    document.head.append(script)
  })
  return loading
}

/**
 * Cloudflare's security check. Calls `onToken` with a token, or null once it can no longer be used.
 * Each token works once: change this component's `key` to start a new check.
 */
export default function Turnstile({ language, onToken, onUnavailable }) {
  const boxRef = useRef(null)

  useEffect(() => {
    let removed = false
    let widget
    const clear = () => onToken(null)
    const fail = () => {
      if (removed) return true
      clear()
      onUnavailable()
      return true // handled, so Cloudflare does not log it
    }

    loadTurnstile()
      .then((turnstile) => {
        if (removed) return
        widget = turnstile.render(boxRef.current, {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
          language,
          theme: 'light',
          size: boxRef.current.clientWidth < FULL_WIDTH ? 'compact' : 'flexible',
          callback: onToken,
          'expired-callback': clear,
          'timeout-callback': clear,
          'error-callback': fail,
          'unsupported-callback': fail,
        })
      })
      .catch(fail)

    return () => {
      removed = true
      clear()
      if (widget) window.turnstile.remove(widget)
    }
  }, [language, onToken, onUnavailable])

  // Room for the widget before it loads, so the form does not jump.
  return <div ref={boxRef} className="min-h-[140px] min-[390px]:min-h-[65px] leading-[0]" />
}
