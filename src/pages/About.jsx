import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useInView, useReducedMotion } from 'framer-motion'
import { Phone } from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor, clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

// The divider above each qualification draws once, left to right. The text never moves.
const RULE_DELAYS_MS = [0, 70, 120]

export default function About() {
  const { language } = useLanguage();
  const t = translations[language];
  const qualificationsRef = useRef(null)
  const inView = useInView(qualificationsRef, { once: true, amount: 0.2 })
  const drawn = useReducedMotion() || inView

  useDocumentMeta({
    title: 'About Dr. Pramod Kumar Rai',
    description:
      'MBBS (BHU), MS, M.Ch. Urology (AIIMS, New Delhi). Urologist, andrologist, laparoscopic and transplant surgeon practicing at JLN Hospital, Sector 9, Bhilai.',
    path: '/about',
  })

  return (
    <>
      {/* Introduction: the mirror of Home, photo on the left */}
      <section className="container-clinic grid grid-cols-1 md:grid-cols-[1fr_1.45fr] md:grid-rows-[auto_1fr] md:gap-x-8 lg:gap-x-16">
        <h1 className="about-rise md:col-start-2 pt-8 md:pt-10 lg:pt-16 text-[2.25rem] lg:text-[2.75rem] leading-[1.15] font-extrabold tracking-[-0.01em]">
          {t.doctorName}
        </h1>

        <div className="relative mt-6 md:mt-0 overflow-hidden aspect-[4/5] md:aspect-auto lg:aspect-[3/4] md:col-start-1 md:row-start-1 md:row-span-2 lg:self-start">
          <img
            src={doctor.photo}
            alt={`${t.doctorName}, ${t.heroBadge}`}
            width="1237"
            height="1272"
            loading="eager"
            fetchpriority="high"
            className="about-settle absolute inset-0 w-full h-full object-cover object-top"
          />
        </div>

        <div className="md:col-start-2 pt-6 md:pt-5">
          <div className="about-rise-soft space-y-5 max-w-[38rem]">
            <p className="text-lg lg:text-[1.375rem] leading-relaxed lg:leading-[1.6] text-ink">
              {t.aboutBioPara1Template.replace('{name}', t.doctorName)}
            </p>
            <p className="text-lg leading-relaxed text-muted">{t.aboutBioPara2}</p>
          </div>

          {/* On phones the fixed bar at the bottom holds these two actions. */}
          <div className="hidden md:flex flex-wrap gap-3 mt-7">
            <Button as={Link} to="/appointment">{t.bookAppointment}</Button>
            <Button as="a" href={`tel:${clinic.phone}`} variant="outline" icon={Phone} iconPosition="left">
              {clinic.phoneDisplay}
            </Button>
          </div>
        </div>
      </section>

      {/* Qualifications */}
      <section className="container-clinic py-16 md:py-28">
        <SectionTitle title={t.academicQualificationsEyebrow} subtitle={t.aboutQualSubtitle} />
        <ul ref={qualificationsRef} className="mt-8 md:mt-12">
          {t.qualifications.map(({ degree, institute, description }, i) => (
            <li
              key={degree}
              className="relative py-6 md:py-8 grid grid-cols-1 md:grid-cols-[1.45fr_1fr] gap-x-16 gap-y-2 md:items-baseline"
            >
              <span
                aria-hidden="true"
                style={{ transform: `scaleX(${drawn ? 1 : 0})`, transitionDelay: `${RULE_DELAYS_MS[i]}ms` }}
                className="absolute inset-x-0 top-0 h-px bg-field origin-left transition-transform duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
              />
              <div>
                <h3 className="text-[1.875rem] lg:text-[2.75rem] leading-[1.2] font-extrabold">{degree}</h3>
                {institute && <p className="mt-1 text-lg md:text-[1.375rem] leading-snug text-ink">{institute}</p>}
              </div>
              <p className="text-lg leading-relaxed text-muted">{description}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Areas of expertise */}
      <section className="bg-stone">
        <div className="container-clinic py-14 md:py-24">
          <SectionTitle title={t.aboutExpertiseTitle} subtitle={t.aboutExpertiseSubtitle} />
          <ul className="mt-8 md:mt-12 grid grid-cols-1 md:grid-cols-2 md:gap-x-16">
            {t.expertiseCards.map((area) => (
              <li key={area.title} className="border-t border-field/50 py-5 md:py-6">
                <h3 className="text-[1.375rem] leading-snug font-bold">{area.title}</h3>
                <p className="mt-1.5 text-muted leading-relaxed">{area.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Current hospital, then guiding principles */}
      <section className="container-clinic py-14 md:py-24">
        <div className="border-y border-line py-6 md:py-8 grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-x-16 gap-y-1 md:items-baseline">
          <h2 className="font-body font-semibold text-lg">{t.currentHospitalTitle}</h2>
          <p className="font-display font-bold text-[1.375rem] md:text-[1.875rem] leading-snug text-indigo">
            {t.hospitalName}
            <span className="block mt-1 font-body font-normal text-lg text-muted">{t.hospitalLocation}</span>
          </p>
        </div>

        <h2 className="mt-14 md:mt-20 text-[1.875rem] leading-tight font-bold">{t.guidingPrinciplesTitle}</h2>
        <div className="mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-3 gap-x-12 gap-y-7">
          {t.missionVisionCards.map((item) => (
            <div key={item.title}>
              <h3 className="font-body font-semibold text-lg">{item.title}</h3>
              <p className="mt-1 text-muted leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
