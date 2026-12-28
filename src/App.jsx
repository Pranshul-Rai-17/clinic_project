import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import FloatingActions from './components/FloatingActions.jsx'
import PageTransition from './components/PageTransition.jsx'
import PageLoader from './components/PageLoader.jsx'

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

function App() {
  const location = useLocation()

  // The admin area has its own layout, without the public menu and buttons.
  if (/^\/admin(\/|$)/.test(location.pathname)) {
    return (
      <div className="min-h-screen bg-white font-body text-clinic-ink">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/admin/*" element={<Admin />} />
          </Routes>
        </Suspense>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-white font-body text-clinic-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:bg-white focus:text-clinic-navy focus:px-4 focus:py-2.5 focus:rounded-full focus:shadow-floating focus:font-label focus:font-semibold"
      >
        Skip to main content
      </a>

      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<PageLoader />}>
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
        </Suspense>
      </main>
      <Footer />
      <FloatingActions />
    </div>
  )
}

export default App
