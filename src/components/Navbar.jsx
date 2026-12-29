import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Phone } from 'lucide-react'
import Button from './Button.jsx'
import { clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";


export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const { language, toggleLanguage } = useLanguage();
  const t = translations[language];

  const navLinks = [
    { label: t.home, to: "/" },
    { label: t.about, to: "/about" },
    { label: t.services, to: "/services" },
    { label: t.faq, to: "/faq" },
    { label: t.contact, to: "/contact" },
  ];

  const isAppointmentActive = location.pathname === '/appointment'

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <header
      className="sticky top-0 z-50 bg-stone border-b border-line"
    >
      <nav className="container-clinic flex items-center justify-between h-16 lg:h-20" aria-label="Primary">
        <Link to="/" className="flex flex-col whitespace-nowrap">
          <span className="font-display font-extrabold text-indigo text-lg xl:text-xl leading-tight">
            {t.doctorName}
          </span>
          <span className="text-sm leading-tight text-muted">{t.clinicTagline}</span>
        </Link>

        <ul className="hidden lg:flex items-center gap-6 xl:gap-8">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to
            return (
              <li key={link.label}>
                <Link
                  to={link.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center min-h-[44px] text-base font-medium whitespace-nowrap underline-offset-8 decoration-2 decoration-madder transition-colors duration-150 ${isActive ? 'text-indigo font-semibold underline' : 'text-ink hover:text-madder'}`}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="hidden lg:flex items-center gap-3 xl:gap-4">
          <a
            href={`tel:${clinic.phone}`}
            className="flex items-center gap-2 min-h-[44px] font-semibold whitespace-nowrap text-indigo hover:text-madder"
          >
            <Phone size={16} strokeWidth={2.25} />
            {clinic.phoneDisplay}
          </a>

          <button
            onClick={toggleLanguage}
            className="min-h-[44px] px-3 rounded border border-field bg-white font-medium text-ink hover:bg-stone transition-colors duration-150"
          >
            {language === "en" ? "हिंदी" : "English"}
          </button>

          <Button
            as={Link}
            to="/appointment"
            variant="primary"
            aria-current={isAppointmentActive ? 'page' : undefined}
            className={`!min-h-[44px] !px-5 whitespace-nowrap ${isAppointmentActive ? 'underline underline-offset-4' : ''}`}
          >
            {t.bookAppointment}
          </Button>
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="lg:hidden w-11 h-11 -mr-2 flex items-center justify-center text-indigo rounded"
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
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="lg:hidden overflow-hidden bg-stone border-t border-line"
          >
            <div className="container-clinic py-4 flex flex-col gap-2">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.to
                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex items-center min-h-[44px] text-lg font-medium underline-offset-8 decoration-2 decoration-madder ${isActive ? 'text-indigo font-semibold underline' : 'text-ink'}`}
                  >
                    {link.label}
                  </Link>
                )
              })}
              <a
                href={`tel:${clinic.phone}`}
                className="flex items-center gap-2 min-h-[44px] text-lg font-semibold text-indigo"
              >
                <Phone size={17} strokeWidth={2.25} />
                {clinic.phoneDisplay}
              </a>

              <button
                onClick={toggleLanguage}
                className="min-h-[44px] px-3 rounded border border-field font-medium text-ink hover:bg-ivory transition-colors duration-150"
              >
                {language === "en" ? "हिंदी" : "English"}
              </button>

              <Button
                as={Link}
                to="/appointment"
                onClick={() => setOpen(false)}
                variant="primary"
                aria-current={isAppointmentActive ? 'page' : undefined}
                className="w-full"
              >
                {t.bookAppointment}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
