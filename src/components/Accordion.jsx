import { useId, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'

/**
 * Accessible accordion. Each item is a native <button> so it's keyboard
 * operable by default (Enter/Space toggles, Tab moves between items).
 * `defaultOpenIndex` optionally opens one item on mount.
 */
export default function Accordion({ items, defaultOpenIndex = null }) {
  const [openIndex, setOpenIndex] = useState(defaultOpenIndex)
  const baseId = useId()

  return (
    <div className="flex flex-col gap-4">
      {items.map((item, i) => {
        const isOpen = openIndex === i
        const buttonId = `${baseId}-button-${i}`
        const panelId = `${baseId}-panel-${i}`

        return (
          <div
            key={item.question}
            className="rounded-clinic bg-white border border-clinic-mist shadow-card overflow-hidden"
          >
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-4 text-left px-6 py-5 md:px-7 md:py-6 focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-[-2px]"
              >
                <span className="font-display font-semibold text-clinic-navy text-base md:text-lg">
                  {item.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="shrink-0 w-8 h-8 rounded-full bg-clinic-fog flex items-center justify-center text-clinic-navy"
                  aria-hidden="true"
                >
                  <Plus size={16} strokeWidth={2.5} />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <p className="px-6 pb-6 md:px-7 md:pb-7 text-sm md:text-base text-clinic-ink/70 leading-relaxed">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
