import { motion } from 'framer-motion'

/**
 * Wraps a page's content so route changes fade/slide in and out smoothly.
 * Used only in App.jsx around each <Route> element — page files themselves
 * stay untouched.
 */
export default function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.35, ease: 'easeInOut' }}
    >
      {children}
    </motion.div>
  )
}
