import { Link } from 'react-router-dom'
import { MapPin, Phone, Clock, Cross } from 'lucide-react'
import { clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

export default function Footer() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <footer className="bg-clinic-navy text-white/90">
      <div className="container-clinic py-16 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
              <Cross size={18} className="text-clinic-sky" strokeWidth={2.5} />
            </span>
            <span className="font-display font-semibold text-white text-lg">
              Dr. Pramod Kumar Rai
            </span>
          </div>
          <p className="text-sm leading-relaxed text-white/60 max-w-xs">
            {t.footerTagline}
          </p>
        </div>

        <div>
          <h4 className="font-label font-semibold text-sm tracking-[0.14em] uppercase text-clinic-sky mb-4">
            {t.visitClinicLabel}
          </h4>
          <div className="flex items-start gap-3 text-sm text-white/70 mb-3">
            <MapPin size={17} className="mt-0.5 shrink-0" />
            <span>
              {clinic.addressLines.join(', ')}
            </span>
          </div>
          <a
            href={`tel:${clinic.phone}`}
            className="flex items-center gap-3 text-sm text-white/70 hover:text-white transition-colors"
          >
            <Phone size={17} className="shrink-0" />
            {clinic.phoneDisplay}
          </a>
        </div>

        <div>
          <h4 className="font-label font-semibold text-sm tracking-[0.14em] uppercase text-clinic-sky mb-4">
            {t.clinicTimingsLabel}
          </h4>
          <ul className="space-y-3">
            {timings.map((tm) => (
              <li key={tm.days} className="flex items-start gap-3 text-sm text-white/70">
                <Clock size={17} className="mt-0.5 shrink-0" />
                <span>
                  <span className="block text-white/85 font-medium">{tm.days}</span>
                  {tm.slots.join(' & ')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-clinic py-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/45">
          <p>© {new Date().getFullYear()} {clinic.name}. {t.allRightsReserved}</p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-6">
            <Link to="/" className="hover:text-white/70 transition-colors">{t.home}</Link>
            <Link to="/about" className="hover:text-white/70 transition-colors">{t.about}</Link>
            <Link to="/services" className="hover:text-white/70 transition-colors">{t.services}</Link>
            <Link to="/faq" className="hover:text-white/70 transition-colors">{t.faq}</Link>
            <Link to="/contact" className="hover:text-white/70 transition-colors">{t.contact}</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
