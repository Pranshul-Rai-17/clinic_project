import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { translations } from '../data/translations'

/**
 * Shows a private tracking link once. The token goes after "#", which browsers
 * never send to a server, so it stays out of logs.
 */
export default function TrackingLink({ token, language = 'en' }) {
  const t = translations[language]
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/track#${token}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false) // The link can still be selected and copied by hand.
    }
  }

  const actionClass =
    'inline-flex items-center justify-center gap-2 rounded-full border border-clinic-navy/25 px-4 py-2.5 text-sm font-label font-semibold text-clinic-navy hover:bg-clinic-fog transition-colors'

  return (
    <div className="text-left">
      <input
        readOnly
        value={link}
        aria-label={t.trackLinkLabel}
        onFocus={(e) => e.target.select()}
        className="w-full rounded-xl border border-clinic-mist bg-clinic-fog px-4 py-3 text-sm text-clinic-ink"
      />
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={copy} className={actionClass}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          <span aria-live="polite">{copied ? t.trackCopied : t.trackCopy}</span>
        </button>
        <a href={link} target="_blank" rel="noopener noreferrer" className={actionClass}>
          <ExternalLink size={16} />
          {t.trackOpen}
        </a>
      </div>
    </div>
  )
}
