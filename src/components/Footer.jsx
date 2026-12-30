import { Link } from 'react-router-dom'
import ClinicHours from './ClinicHours.jsx'
import { clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

export default function Footer() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <footer className="bg-indigo text-white pb-[max(9rem,calc(5.5rem+env(safe-area-inset-bottom)))] md:pb-0">
      <div className="container-clinic py-14 md:py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.2fr] gap-10 lg:gap-16">
        <div className="md:col-span-2 lg:col-span-1">
          <p className="font-display font-extrabold text-[1.875rem] leading-tight">{t.doctorName}</p>
          <p className="mt-3 text-white/80 leading-relaxed max-w-sm">{t.footerTagline}</p>
        </div>

        <div>
          <h2 className="font-body font-semibold text-lg text-white mb-3">{t.visitClinicLabel}</h2>
          <address className="not-italic text-white/90 leading-relaxed">
            {t.addressLines.map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </address>
          <a
            href={`tel:${clinic.phone}`}
            className="mt-2 inline-flex items-center min-h-[44px] text-lg font-semibold underline underline-offset-4 decoration-white/40 hover:decoration-white"
          >
            {clinic.phoneDisplay}
          </a>
        </div>

        <div>
          <h2 className="font-body font-semibold text-lg text-white mb-3">{t.clinicTimingsLabel}</h2>
          <ClinicHours light />
        </div>
      </div>

      <div className="border-t border-white/25">
        <div className="container-clinic py-4 flex flex-col md:flex-row md:items-center justify-between gap-2 text-sm text-white/80">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 -my-1">
            {[['/', t.home], ['/about', t.about], ['/services', t.services], ['/faq', t.faq], ['/contact', t.contact]].map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex items-center min-h-[44px] hover:text-white hover:underline underline-offset-4">{label}</Link>
            ))}
          </nav>
          <p>© {new Date().getFullYear()} {t.doctorName}. {t.allRightsReserved}</p>
        </div>
      </div>
    </footer>
  )
}
