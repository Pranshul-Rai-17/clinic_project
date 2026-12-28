import { motion } from 'framer-motion'
import { Phone } from 'lucide-react'
import { clinic } from '../data/clinicInfo.js'

/**
 * Fixed-position Call button, visible on every page.
 * Sits above page content (z-40), below the sticky navbar (z-50) and
 * below modals (z-100).
 */
export default function FloatingActions() {
  return (
    <div className="fixed bottom-6 right-5 md:bottom-8 md:right-8 z-40 flex flex-col items-end gap-3">
      <motion.a
        href={`tel:${clinic.phone}`}
        aria-label="Call the clinic"
        initial={{ opacity: 0, scale: 0.5, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 1.15, type: 'spring', stiffness: 260, damping: 18 }}
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.94 }}
        className="w-14 h-14 rounded-full bg-clinic-navy shadow-floating flex items-center justify-center text-white"
      >
        <Phone size={22} strokeWidth={2.25} />
      </motion.a>
    </div>
  )
}
