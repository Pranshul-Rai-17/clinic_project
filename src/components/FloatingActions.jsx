import { Link, useLocation } from 'react-router-dom'
import { Phone } from 'lucide-react'
import Button from './Button.jsx'
import { clinic } from '../data/clinicInfo.js'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../data/translations'

/**
 * Phone-only bar with the two main actions. Sits above page content (z-40),
 * below the sticky navbar (z-50) and modals (z-100). The footer leaves room for it.
 * The 4rem at the bottom keeps the buttons clear of the "Powered by Netlify" badge (64px high, blocks
 * taps). Without the badge, drop both max() and keep their calc().
 */
export default function FloatingActions() {
  const { language } = useLanguage()
  const t = translations[language]
  const isBooking = useLocation().pathname === '/appointment'

  return (
    <div className="md:hidden fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-line bg-ivory px-5 pt-2 pb-[max(4rem,calc(0.5rem+env(safe-area-inset-bottom)))]">
      <Button as="a" href={`tel:${clinic.phone}`} variant="outline" icon={Phone} iconPosition="left" className="flex-1 !px-3 whitespace-nowrap">
        {t.callLabel}
      </Button>
      {!isBooking && (
        <Button as={Link} to="/appointment" className="flex-[2] !px-3">
          {t.bookAppointment}
        </Button>
      )}
    </div>
  )
}
