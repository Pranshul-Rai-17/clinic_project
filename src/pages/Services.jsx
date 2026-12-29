import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useInView, useReducedMotion } from 'framer-motion'
import { Phone } from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

// Dividers draw once, left to right, one row after another. The text never moves.
const ROW_DELAYS_MS = [0, 70, 120]
const DRAW = 'origin-left transition-transform duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)]'

/** `sideBySide` puts the services in two columns, for a group of two. */
function ServiceList({ services, sideBySide = false }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.2 })
  const transform = `scaleX(${useReducedMotion() || inView ? 1 : 0})`

  return (
    <div ref={ref} className="relative">
      <ul className={sideBySide ? 'grid grid-cols-1 md:grid-cols-2 md:gap-x-16' : ''}>
        {services.map((service, i) => (
          <li key={service.title} className="relative py-5 md:py-6">
            <span
              aria-hidden="true"
              style={{ transform, transitionDelay: `${ROW_DELAYS_MS[i]}ms` }}
              className={`absolute inset-x-0 top-0 h-px bg-field/50 ${DRAW}`}
            />
            <h3 className="text-[1.375rem] leading-snug font-bold">{service.title}</h3>
            <p className="mt-1.5 text-lg text-muted leading-relaxed max-w-[38rem]">{service.description}</p>
          </li>
        ))}
      </ul>
      <span aria-hidden="true" style={{ transform }} className={`lead-rule ${DRAW}`} />
    </div>
  )
}

export default function Services() {
  const { language } = useLanguage();
  const t = translations[language];
  const consultations = t.serviceGroups.at(-1)

  useDocumentMeta({
    title: 'Urology Services',
    description:
      'Kidney stones, UTIs, prostate disorders, male infertility, erectile dysfunction, incontinence, hematuria, and general urology consultations in Bhilai.',
    path: '/services',
  })

  const actions = (
    <>
      <Button as={Link} to="/appointment">{t.bookAppointment}</Button>
      <Button as="a" href={`tel:${clinic.phone}`} variant="outline" icon={Phone} iconPosition="left">
        {clinic.phoneDisplay}
      </Button>
    </>
  )

  return (
    <>
      {/* Introduction, with links to each group */}
      <section className="container-clinic pt-8 md:pt-16 pb-14 md:pb-20 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-10 lg:gap-20">
        <div>
          <h1 className="about-rise text-[2.25rem] md:text-[3.25rem] leading-[1.15] font-extrabold tracking-[-0.01em] max-w-[40rem]">
            {t.servicesPageTitle}
          </h1>
          <p className="about-rise-soft mt-4 md:mt-5 text-lg md:text-[1.375rem] md:leading-[1.6] leading-relaxed text-ink max-w-[38rem]">
            {t.servicesPageSubtitle}
          </p>
          {/* On phones the fixed bar at the bottom holds these two actions. */}
          <div className="hidden md:flex flex-wrap gap-3 mt-7">{actions}</div>
        </div>

        <nav aria-label={t.services} className="relative lg:self-end">
          <ul className="border-t border-line">
            {t.serviceGroups.map((group) => (
              <li key={group.id} className="border-b border-line">
                <a
                  href={`#${group.id}`}
                  className="flex items-center min-h-[52px] py-2 text-lg font-medium text-indigo hover:text-madder transition-colors duration-150"
                >
                  {group.title}
                </a>
              </li>
            ))}
          </ul>
          <span aria-hidden="true" className="lead-rule signature-rule" />
        </nav>
      </section>

      {t.serviceGroups.slice(0, -1).map((group, i) => (
        <section key={group.id} id={group.id} className={`scroll-mt-16 lg:scroll-mt-20 ${i % 2 ? 'bg-stone' : ''}`}>
          <div className="container-clinic py-14 md:py-24 grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-8 lg:gap-20">
            <SectionTitle title={group.title} />
            <ServiceList services={group.services} />
          </div>
        </section>
      ))}

      {/* Consultations, then booking */}
      <section id={consultations.id} className="scroll-mt-16 lg:scroll-mt-20 bg-stone">
        <div className="container-clinic py-14 md:py-24">
          <SectionTitle title={consultations.title} />
          <div className="mt-8 md:mt-12">
            <ServiceList services={consultations.services} sideBySide />
          </div>

          <div className="mt-12 md:mt-20 flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-16">
            <div>
              <h2 className="text-[1.875rem] leading-tight font-bold">{t.notSureServiceHeading}</h2>
              <p className="mt-2 text-lg leading-relaxed text-muted">{t.notSureServiceDesc}</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">{actions}</div>
          </div>
        </div>
      </section>
    </>
  )
}
