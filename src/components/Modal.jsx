import { useEffect, useRef, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, X } from 'lucide-react'

/**
 * Centered overlay modal used for the appointment success confirmation.
 * Controlled entirely by the `open` prop from the parent page.
 */
export default function Modal({ open, onClose, title, children }) {
  const closeButtonRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-clinic-navy/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white rounded-clinic shadow-floating p-8 md:p-10 text-center"
          >
            <button
              ref={closeButtonRef}
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 text-clinic-ink/40 hover:text-clinic-ink transition-colors focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-2 rounded-full"
            >
              <X size={20} />
            </button>

            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.1, type: 'spring', stiffness: 260, damping: 18 }}
              className="mx-auto w-16 h-16 rounded-full bg-clinic-teal/10 flex items-center justify-center mb-5"
              aria-hidden="true"
            >
              <CheckCircle2 size={34} className="text-clinic-teal" strokeWidth={2} />
            </motion.div>

            {title && (
              <h3 id={titleId} className="text-xl md:text-2xl font-display font-semibold text-clinic-navy mb-2">
                {title}
              </h3>
            )}
            <div className="text-sm md:text-base text-clinic-ink/70 leading-relaxed">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
