import { Link } from 'react-router-dom'
import { Phone } from 'lucide-react'
import Button from './Button.jsx'
import ClinicHours from './ClinicHours.jsx'
import { doctor, clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

/** Laid out like the doctor's letterhead: name, degrees, specialty, hours, address. */
export default function HeroSection() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <section className="container-clinic !px-0 md:!px-10 grid grid-cols-1 md:grid-cols-[1.45fr_1fr] md:gap-x-8 lg:gap-x-16">
      <div className="relative w-full h-[17.5rem] md:h-0 md:min-h-full md:col-start-2 md:row-start-1 lg:row-span-2">
        <span aria-hidden="true" className="photo-mount hidden md:block" />
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={doctor.photo}
            alt={`${t.doctorName}, ${t.heroBadge}`}
            width="960"
            height="1280"
            loading="eager"
            fetchpriority="high"
            className="about-settle absolute inset-0 w-full h-full object-cover object-[0%_9%] md:object-[35%_0%] xl:object-left-top"
          />
        </div>
      </div>

      <div className="px-5 md:px-0 pt-6 md:pt-10 md:col-start-1 md:row-start-1">
        <h1 className="about-rise text-[2.5rem] md:text-[4rem] leading-[1.1] font-extrabold tracking-[-0.02em]">
          {t.doctorName}
        </h1>
        <div aria-hidden="true" className="relative">
          <span className="signature-rule absolute left-0 top-[5px] md:top-[9px] w-14 h-0.5 bg-madder" />
        </div>
        <ul className="about-rise-soft mt-3 md:mt-5 text-lg md:text-[1.375rem] leading-snug text-ink">
          {t.qualifications.map(({ degree, institute }) => (
            <li key={degree}>
              <span className="font-semibold">{degree}</span>
              {institute && <span className="text-muted">, {institute}</span>}
            </li>
          ))}
        </ul>
        <p className="about-rise-soft mt-2 text-lg md:text-[1.375rem] leading-snug text-ink">{t.heroBadge}</p>

        <p className="about-rise-soft mt-6 text-lg leading-relaxed text-muted max-w-[34rem]">{t.heroDescription}</p>

        {/* On phones the fixed bar at the bottom holds these two actions. */}
        <div className="hidden md:flex flex-wrap gap-3 mt-7">
          <Button as={Link} to="/appointment">{t.bookAppointment}</Button>
          <Button as="a" href={`tel:${clinic.phone}`} variant="outline" icon={Phone} iconPosition="left">
            {clinic.phoneDisplay}
          </Button>
        </div>
      </div>

      <div className="px-5 md:px-0 pt-9 md:col-span-2 lg:col-span-1 lg:col-start-1 grid grid-cols-1 sm:grid-cols-[1.45fr_1fr] gap-8 sm:gap-10">
        <div>
          <h2 className="font-body font-semibold text-lg mb-2">{t.clinicTimingsLabel}</h2>
          <div className="relative">
            <ClinicHours />
            <span aria-hidden="true" className="lead-rule" />
          </div>
        </div>
        <div>
          <h2 className="font-body font-semibold text-lg mb-2">{t.clinicAddressTitle}</h2>
          <div className="relative">
            <address className="not-italic border-t border-line pt-3 leading-relaxed">
              {t.addressLines.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </address>
            <span aria-hidden="true" className="lead-rule" />
          </div>
          <a
            href="https://maps.google.com/?q=Lily+416,+Talpuri+A+Block,+Bhilai,+Chhattisgarh"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link mt-1"
          >
            {t.openInGoogleMaps}
          </a>
        </div>
      </div>
    </section>
  )
}
