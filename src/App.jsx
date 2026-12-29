import { Suspense, lazy, useLayoutEffect, useRef } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import FloatingActions from './components/FloatingActions.jsx'
import PageTransition, { PageAppearContext } from './components/PageTransition.jsx'
import PageLoader from './components/PageLoader.jsx'
import PageError from './components/PageError.jsx'

// NOTE: This is Part 5 of the build.
// The site is now positioned as an informational clinic website rather
// than a promotional one. The Gallery page has been removed.

const Home = lazy(() => import('./pages/Home.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Services = lazy(() => import('./pages/Services.jsx'))
const Appointment = lazy(() => import('./pages/Appointment.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const FAQ = lazy(() => import('./pages/FAQ.jsx'))
const Track = lazy(() => import('./pages/Track.jsx'))
const Admin = lazy(() => import('./pages/admin/Admin.jsx'))

// Clicks with these keys open a new tab or window, so the browser handles them.
const hasModifier = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey

// Done here rather than by the browser, which would add a history entry for #main-content.
function skipToMain(e) {
  if (hasModifier(e)) return
  e.preventDefault()
  const main = document.getElementById('main-content')
  // Focusable only while focused, so clicking text in the page does not move the focus here.
  main.tabIndex = -1
  main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true })
  main.focus({ preventScroll: true })
  main.scrollIntoView()
}

function App() {
  const location = useLocation()

  // Links open a page at the top; Back and Forward return to where the visitor left it.
  // This must be read here: inside <Routes location> the navigation type is always POP.
  const isBackOrForward = useNavigationType() === 'POP'
  const leftAt = useRef(new Map())
  const pageOnScreen = useRef(null)
  useLayoutEffect(
    () => {
      // Until it has appeared, a page opened from a link belongs at the top, even if reached by Forward.
      if (!isBackOrForward) leftAt.current.set(location.key, 0)
      return () => {
        // Pressing Back and Forward quickly can leave a page before it has appeared.
        if (pageOnScreen.current === location.pathname) leftAt.current.set(location.key, window.scrollY)
      }
    },
    [location.key]
  )
  // Leaving Appointment clears its form, so it always opens at the top.
  const openAt = isBackOrForward && location.pathname !== '/appointment' ? leftAt.current.get(location.key) : 0
  const onPageAppear = () => {
    pageOnScreen.current = location.pathname
    if (openAt !== undefined) window.scrollTo(0, openAt)
    // Runs when the page leaves, or the loader covers it: the scroll position is no longer its own.
    return () => { pageOnScreen.current = null }
  }

  // Only this file restores the position. The browser would also try, moving a page while it is still
  // fading out, so quick Back and Forward presses ended at the top. Services needs the browser's
  // restoration for its group links; tracking and admin keep it too. Browsers store this on each
  // history entry, so it is set on every page change and never read back.
  useLayoutEffect(() => {
    const browserRestores = /^\/(services|track|admin)(\/|$)/.test(location.pathname)
    window.history.scrollRestoration = browserRestores ? 'auto' : 'manual'
    // Back came before the page had finished leaving, so it will not appear again.
    if (!browserRestores && isBackOrForward && pageOnScreen.current === location.pathname && leftAt.current.has(location.key)) {
      window.scrollTo(0, leftAt.current.get(location.key))
    }
  }, [location.key])

  // React Router would treat the FAQ link on FAQ as a new visit, which closes the open answers.
  const stayOnFaq = (e) => {
    if (location.pathname === '/faq' && !hasModifier(e) && e.target.closest('a[href="/faq"]')) e.preventDefault()
  }

  // The admin area has its own layout, without the public menu and buttons.
  if (/^\/admin(\/|$)/.test(location.pathname)) {
    return (
      <div lang="en" className="admin-colours min-h-screen bg-white font-body text-ink">
        <PageError admin>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/admin/*" element={<Admin />} />
            </Routes>
          </Suspense>
        </PageError>
      </div>
    )
  }

  return (
    <div onClickCapture={stayOnFaq} className="min-h-screen flex flex-col bg-ivory font-body text-ink">
      <a
        href="#main-content"
        onClick={skipToMain}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:bg-white focus:text-indigo focus:px-4 focus:py-2.5 focus:rounded focus:shadow-floating focus:font-label focus:font-semibold"
      >
        Skip to main content
      </a>

      <div className="shirt-stripe" aria-hidden="true" />
      <Navbar />
      {/* The footer waits with the page, so it is never drawn under the loader and then pushed down. */}
      <Suspense fallback={<main id="main-content" className="flex-1"><PageLoader /></main>}>
        <main id="main-content" className="flex-1 scroll-mt-16 lg:scroll-mt-20 focus:outline-none">
          <PageAppearContext.Provider value={onPageAppear}>
            <AnimatePresence mode="wait" initial={false}>
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<PageTransition><Home /></PageTransition>} />
                <Route path="/about" element={<PageTransition><About /></PageTransition>} />
                <Route path="/services" element={<PageTransition><Services /></PageTransition>} />
                <Route path="/appointment" element={<PageTransition><Appointment /></PageTransition>} />
                <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
                <Route path="/faq" element={<PageTransition><FAQ /></PageTransition>} />
                <Route path="/track" element={<PageTransition><Track /></PageTransition>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatePresence>
          </PageAppearContext.Provider>
        </main>
        <Footer />
      </Suspense>
      <FloatingActions />
    </div>
  )
}

export default App
