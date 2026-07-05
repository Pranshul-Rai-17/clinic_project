import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Phone, Cross } from 'lucide-react'
import Button from './Button.jsx'
import { clinic } from '../data/clinicInfo.js'

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/90 backdrop-blur-md shadow-card' : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <nav className="container-clinic flex items-center justify-between h-20" aria-label="Primary">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="w-9 h-9 rounded-lg bg-clinic-navy flex items-center justify-center">
            <Cross size={18} className="text-white" strokeWidth={2.5} />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display font-semibold text-clinic-navy text-[1.05rem]">
              Dr. Pramod Kumar Rai
            </span>
            <span className="text-[0.7rem] tracking-[0.14em] uppercase text-clinic-teal font-label font-medium">
              Urology Clinic
            </span>
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-6 xl:gap-8">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to
            return (
              <li key={link.label}>
                <Link
                  to={link.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-sm font-label font-medium transition-colors focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-4 rounded-sm ${
                    isActive ? 'text-clinic-navy' : 'text-clinic-ink/80 hover:text-clinic-navy'
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="hidden lg:flex items-center gap-4">
          <a
            href={`tel:${clinic.phone}`}
            className="flex items-center gap-2 text-sm font-label font-semibold text-clinic-navy"
          >
            <Phone size={16} strokeWidth={2.25} />
            {clinic.phoneDisplay}
          </a>
          <Button as="a" href="/appointment" variant="primary" className="!py-2.5 !px-5 text-sm">
            Book Appointment
          </Button>
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="lg:hidden p-2 -mr-2 text-clinic-navy focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-2 rounded-md"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            className="lg:hidden overflow-hidden bg-white border-t border-clinic-mist"
          >
            <div className="container-clinic py-6 flex flex-col gap-5">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.to
                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={`text-base font-label font-medium ${
                      isActive ? 'text-clinic-navy' : 'text-clinic-ink/85'
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              })}
              <a
                href={`tel:${clinic.phone}`}
                className="flex items-center gap-2 text-base font-label font-semibold text-clinic-navy"
              >
                <Phone size={17} strokeWidth={2.25} />
                {clinic.phoneDisplay}
              </a>
              <Button as="a" href="/appointment" variant="primary" className="w-full">
                Book Appointment
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
