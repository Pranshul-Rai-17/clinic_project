import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { motion, usePresence } from 'framer-motion'
import PageError from './PageError.jsx'

/** Called as a page appears, to set its scroll position. Returns what to run when it leaves. */
export const PageAppearContext = createContext(() => {})

/**
 * Wraps a page's content so route changes fade briefly,
 * and sets the scroll position before the new page is drawn.
 * Used only in App.jsx around each <Route> element — page files themselves
 * stay untouched.
 */
export default function PageTransition({ children }) {
  const onAppear = useContext(PageAppearContext)
  const [isPresent, safeToRemove] = usePresence()
  // The visitor left while this page's code was loading. It leaves without being shown:
  // it never faded in, so waiting for it to fade out would keep it on screen for good.
  const [arrivedLate] = useState(!isPresent)
  const isStale = arrivedLate && !isPresent

  // Only as the page appears. The outgoing page keeps its position while it fades.
  useLayoutEffect(() => {
    if (!isStale) return onAppear()
  }, [isStale])

  useEffect(() => {
    if (!isPresent) safeToRemove()
  }, [isPresent])

  if (isStale) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
    >
      <PageError>{children}</PageError>
    </motion.div>
  )
}
