import { useEffect, useRef, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, X } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../data/translations'

/**
 * Centered overlay modal used for the appointment success confirmation.
 * Controlled entirely by the `open` prop from the parent page.
 */
export default function Modal({ open, onClose, title, children }) {
  const { language } = useLanguage()
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return

      // Keep Tab inside the popup, also when nothing in it has focus.
      const controls = [...dialogRef.current.querySelectorAll('button, a[href], input')]
      const last = controls.length - 1
      const current = controls.indexOf(document.activeElement)
      if (current === -1 || current === (e.shiftKey ? 0 : last)) {
        e.preventDefault()
        controls[e.shiftKey ? last : 0].focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dialogRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          className="fixed inset-0 h-dvh z-[100] flex items-center justify-center px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-ink/60"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col w-full max-w-md max-h-full bg-white rounded-lg shadow-floating text-center"
          >
            <button
              ref={closeButtonRef}
              onClick={onClose}
              aria-label={translations[language].closeLabel}
              className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center bg-white text-muted hover:text-ink transition-colors rounded"
            >
              <X size={20} />
            </button>

            {/* Only this part scrolls, so the close button stays in reach on short screens. */}
            <div className="min-h-0 overflow-y-auto overscroll-contain p-8 md:p-10">
              <CheckCircle2 size={36} className="mx-auto mb-4 text-[#1F5C3D]" strokeWidth={2} aria-hidden="true" />

              {title && (
                <h3 id={titleId} className="text-xl md:text-2xl font-display font-bold mb-2">
                  {title}
                </h3>
              )}
              <div className="text-base text-muted leading-relaxed">
                {children}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
