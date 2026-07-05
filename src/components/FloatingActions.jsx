import { motion } from 'framer-motion'
import { Phone } from 'lucide-react'
import { clinic } from '../data/clinicInfo.js'

const WHATSAPP_MESSAGE = encodeURIComponent(
  `Hello, I would like to book an appointment with ${clinic.name.split('—')[0].trim()}.`
)

/**
 * Fixed-position WhatsApp + Call buttons, visible on every page.
 * Sits above page content (z-40), below the sticky navbar (z-50) and
 * below modals (z-100).
 */
export default function FloatingActions() {
  return (
    <div className="fixed bottom-6 right-5 md:bottom-8 md:right-8 z-40 flex flex-col items-end gap-3">
      <motion.a
        href={`https://wa.me/91${clinic.phone}?text=${WHATSAPP_MESSAGE}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        initial={{ opacity: 0, scale: 0.5, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 1, type: 'spring', stiffness: 260, damping: 18 }}
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.94 }}
        className="relative w-14 h-14 rounded-full bg-[#25D366] shadow-floating flex items-center justify-center text-white"
      >
        <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 animate-ping" />
        <svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" className="relative">
          <path d="M16.004 3C9.377 3 4 8.377 4 15.004c0 2.474.7 4.783 1.914 6.744L4 29l7.435-1.877A11.94 11.94 0 0 0 16.004 27C22.63 27 28 21.63 28 15.004 28 8.377 22.63 3 16.004 3Zm.002 21.7a9.6 9.6 0 0 1-4.9-1.34l-.35-.208-3.51.886.936-3.42-.228-.352a9.63 9.63 0 0 1-1.474-5.262c0-5.33 4.336-9.665 9.666-9.665 2.582 0 5.008 1.006 6.834 2.833a9.598 9.598 0 0 1 2.83 6.836c0 5.33-4.335 9.692-9.804 9.692Zm5.316-7.246c-.29-.146-1.718-.848-1.984-.945-.266-.096-.46-.145-.653.146-.194.29-.75.945-.92 1.14-.17.194-.34.218-.63.073-.29-.146-1.222-.45-2.328-1.436-.86-.767-1.44-1.715-1.61-2.005-.168-.29-.018-.447.128-.592.13-.13.29-.34.436-.51.145-.17.194-.29.29-.484.097-.194.048-.363-.024-.51-.073-.146-.653-1.574-.895-2.155-.236-.567-.476-.49-.653-.5l-.556-.01c-.194 0-.51.073-.777.363-.266.29-1.017.994-1.017 2.423 0 1.43 1.04 2.81 1.185 3.005.146.194 2.048 3.126 4.96 4.383.693.3 1.234.478 1.656.612.696.221 1.33.19 1.832.115.559-.083 1.718-.702 1.96-1.38.242-.678.242-1.26.17-1.38-.073-.122-.267-.194-.557-.34Z" />
        </svg>
      </motion.a>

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
