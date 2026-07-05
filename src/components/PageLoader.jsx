import { Loader2 } from 'lucide-react'

/**
 * Shown briefly while a lazy-loaded route chunk downloads.
 * Kept minimal since chunks are small and this rarely shows after first load.
 */
export default function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="flex items-center justify-center min-h-[60vh] py-24"
    >
      <Loader2 size={28} className="animate-spin text-clinic-navy" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
