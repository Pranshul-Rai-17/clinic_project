import { useRef } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import HeroSection from '../components/HeroSection.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import Accordion from '../components/Accordion.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";
import { Link } from 'react-router-dom'

// Dividers draw once, left to right, one row after another. The text never moves.
const ROW_DELAYS_MS = [0, 70, 120]
const DRAW = 'origin-left transition-transform duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]'

function useDrawn(ref) {
  const inView = useInView(ref, { once: true, amount: 0.2 })
  return useReducedMotion() || inView
}

export default function Home() {
  const { language } = useLanguage();
  const t = translations[language];
  const conditionsRef = useRef(null)
  const expertiseRef = useRef(null)
  const conditionsDrawn = useDrawn(conditionsRef)
  const expertiseDrawn = useDrawn(expertiseRef)

  useDocumentMeta({
    title: 'Urology Clinic in Bhilai',
    description:
      'Dr. Pramod Kumar Rai — consultant urologist, andrologist, and laparoscopic surgeon in Bhilai, Chhattisgarh. Consultation, diagnosis, and treatment information, and appointment booking.',
    path: '/',
  })

  return (
    <>
      <HeroSection />

      {/* Conditions */}
      <section className="container-clinic pt-16 md:pt-28 pb-14 md:pb-24">
        <SectionTitle title={t.homeServicesTitle} />
        <ul ref={conditionsRef} className="mt-8 md:mt-12 grid grid-cols-1 md:grid-cols-2 md:gap-x-16">
          {t.homeServices.map((service, i) => (
            <li key={service.title} className="relative border-t border-transparent py-5 md:py-6">
              <span
                aria-hidden="true"
                style={{ transform: `scaleX(${conditionsDrawn ? 1 : 0})`, transitionDelay: `${ROW_DELAYS_MS[Math.floor(i / 2)]}ms` }}
                className={`absolute inset-x-0 -top-px h-px bg-line ${DRAW}`}
              />
              <h3 className="text-[1.375rem] leading-snug font-bold">{service.title}</h3>
              <p className="mt-1.5 text-muted leading-relaxed">{service.description}</p>
            </li>
          ))}
        </ul>
        <Link to="/services" className="text-link mt-5">{t.viewAllServices}</Link>
      </section>

      {/* The doctor */}
      <section className="bg-stone">
        <div className="container-clinic py-14 md:py-24 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-10 lg:gap-20">
          <div>
            <SectionTitle title={t.aboutHeadingTemplate.replace('{name}', t.doctorName)} />
            <p className="mt-5 text-lg md:text-[1.375rem] md:leading-[1.6] leading-relaxed text-ink">{t.homeAboutBio}</p>
            <Link to="/about" className="text-link mt-4 decoration-field">{t.readFullProfile}</Link>
          </div>
          <div className="lg:self-end">
            <h3 className="font-body font-semibold text-lg mb-2">{t.areasOfExpertise}</h3>
            <div ref={expertiseRef} className="relative">
              <ul className="border-t border-field/50">
                {t.expertiseCards.map((area) => (
                  <li key={area.title} className="border-b border-field/50 py-3 text-lg font-medium">{area.title}</li>
                ))}
              </ul>
              <span aria-hidden="true" style={{ transform: `scaleX(${expertiseDrawn ? 1 : 0})` }} className={`lead-rule ${DRAW}`} />
            </div>
          </div>
        </div>
      </section>

      {/* Before the visit, then common questions */}
      <section className="container-clinic py-14 md:py-28 grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-14 lg:gap-20">
        <div>
          <h2 className="text-[1.875rem] leading-tight font-bold">{t.beforeYourVisitTitle}</h2>
          <ul className="mt-6 list-disc pl-5 marker:text-madder space-y-3 text-lg leading-relaxed">
            {t.beforeVisitTips.map((tip) => (
              <li key={tip} className="pl-1">{tip}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-[1.875rem] leading-tight font-bold mb-6">{t.faqTitle}</h2>
          <Accordion items={t.faqs.slice(0, 4)} />
          <Link to="/faq" className="text-link mt-4">{t.viewAllFaqs}</Link>
        </div>
      </section>
    </>
  )
}
