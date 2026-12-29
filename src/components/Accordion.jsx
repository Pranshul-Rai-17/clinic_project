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
    <div className="border-t border-line">
      {items.map((item, i) => {
        const isOpen = openIndex === i
        const buttonId = `${baseId}-button-${i}`
        const panelId = `${baseId}-panel-${i}`

        return (
          <div
            key={item.question}
            className="border-b border-line"
          >
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-6 text-left py-4 md:py-5 hover:text-madder transition-colors duration-150"
              >
                <span className="font-body font-semibold text-lg md:text-xl leading-snug">
                  {item.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <Plus size={22} strokeWidth={2} />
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
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <p className="pb-6 pr-10 max-w-[68ch] text-base md:text-lg text-muted leading-relaxed">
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
