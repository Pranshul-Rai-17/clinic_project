import { motion } from 'framer-motion'
import {
  MapPin,
  Phone,
  Building2,
  Clock3,
  FileText,
  ScanLine,
  Pill,
  Timer,
  PhoneCall,
  Smartphone,
  CalendarCheck,
  Cross,
  ArrowRight,
} from 'lucide-react'
import HeroSection from '../components/HeroSection.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import FeatureCard from '../components/FeatureCard.jsx'
import Button from '../components/Button.jsx'
import Accordion from '../components/Accordion.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor, clinic, timings, services, faqs, beforeVisitTips } from '../data/clinicInfo.js'

const clinicInfoCards = [
  {
    icon: MapPin,
    title: 'Clinic Address',
    lines: clinic.addressLines,
  },
  {
    icon: Phone,
    title: 'Appointment Contact',
    lines: [clinic.phoneDisplay],
  },
  {
    icon: Building2,
    title: 'Current Hospital',
    lines: [doctor.hospital.name, doctor.hospital.location],
  },
  {
    icon: Clock3,
    title: 'Consultation Hours',
    lines: timings.flatMap((t) => [t.days, ...t.slots]),
  },
]

const beforeVisitIcons = [FileText, ScanLine, Pill, Timer, PhoneCall, Smartphone]

export default function Home() {
  useDocumentMeta({
    title: 'Urology Clinic in Bhilai',
    description:
      'Dr. Pramod Kumar Rai — consultant urologist, andrologist, and laparoscopic surgeon in Bhilai, Chhattisgarh. Consultation, diagnosis, and treatment information, and appointment booking.',
    path: '/',
  })

  return (
    <>
      <HeroSection />

      {/* About Dr. Pramod Kumar Rai */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col gap-5"
          >
            <span className="eyebrow w-fit">
              <Cross size={13} strokeWidth={3} />
              About the Doctor
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-semibold text-clinic-navy leading-tight">
              About {doctor.name}
            </h2>
            <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
              {doctor.name} holds an MBBS, MS, and M.Ch. in Urology from the
              All India Institute of Medical Sciences (AIIMS), New Delhi. He
              practices as a urologist, andrologist, laparoscopic surgeon, and
              transplant surgeon, currently based at Jawaharlal Nehru Hospital
              (JLN), Sector 9, Bhilai, in addition to the private clinic.
            </p>
            <Button as="a" href="/about" variant="outline" icon={ArrowRight} className="w-fit">
              Read Full Profile
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            className="rounded-clinic bg-clinic-fog border border-clinic-mist p-7 md:p-8"
          >
            <h3 className="text-sm font-label font-semibold tracking-[0.1em] uppercase text-clinic-teal mb-4">
              Qualifications
            </h3>
            <ul className="flex flex-col gap-2.5 mb-6">
              {doctor.qualifications.map((q) => (
                <li key={q} className="flex items-start gap-2.5 text-sm md:text-base text-clinic-ink/80">
                  <Cross size={14} className="mt-1 shrink-0 text-clinic-navy" strokeWidth={2.5} />
                  {q}
                </li>
              ))}
            </ul>

            <h3 className="text-sm font-label font-semibold tracking-[0.1em] uppercase text-clinic-teal mb-4">
              Areas of Expertise
            </h3>
            <div className="flex flex-wrap gap-2">
              {doctor.specializations.map((s) => (
                <span
                  key={s}
                  className="text-xs md:text-sm font-label font-medium text-clinic-navy bg-white border border-clinic-mist rounded-full px-3.5 py-1.5"
                >
                  {s}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Services Preview */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow="Areas of Practice"
            title="Conditions treated at this clinic"
            subtitle="An overview of the urological and andrological conditions evaluated and treated here. See all services for details."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">
            {services.map((service, i) => (
              <FeatureCard
                key={service.title}
                index={i}
                icon={Cross}
                title={service.title}
                description={service.description}
              />
            ))}
          </div>
          <div className="flex justify-center mt-12">
            <Button as="a" href="/services" variant="outline">
              View All Services
            </Button>
          </div>
        </div>
      </section>

      {/* Clinic Information */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow="Plan Your Visit"
            title="Clinic Information"
            subtitle="Everything you need to know to reach the clinic and plan your visit."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-14">
            {clinicInfoCards.map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: 'easeOut' }}
                whileHover={{ y: -6 }}
                className="group rounded-clinic bg-white border border-clinic-mist p-6 md:p-7 shadow-card hover:shadow-floating transition-shadow duration-300"
              >
                <div className="w-11 h-11 rounded-xl bg-clinic-fog flex items-center justify-center mb-4 group-hover:bg-clinic-navy transition-colors duration-300">
                  <card.icon
                    size={20}
                    strokeWidth={2}
                    className="text-clinic-navy group-hover:text-white transition-colors duration-300"
                  />
                </div>
                <h3 className="text-base font-display font-semibold text-clinic-navy mb-2">
                  {card.title}
                </h3>
                <div className="text-sm text-clinic-ink/70 leading-relaxed">
                  {card.lines.map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Before Your Visit */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow="Preparation"
            title="Before Your Visit"
            subtitle="A few simple steps to help your consultation go smoothly."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">
            {beforeVisitTips.map((tip, i) => {
              const Icon = beforeVisitIcons[i % beforeVisitIcons.length]
              return (
                <motion.div
                  key={tip}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: i * 0.08, ease: 'easeOut' }}
                  whileHover={{ y: -4 }}
                  className="flex items-start gap-4 rounded-clinic bg-white border border-clinic-mist p-6 shadow-card hover:shadow-floating transition-shadow duration-300"
                >
                  <span className="w-10 h-10 rounded-full bg-clinic-fog flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-clinic-navy" strokeWidth={2} />
                  </span>
                  <p className="text-sm md:text-base text-clinic-ink/75 leading-relaxed pt-1.5">
                    {tip}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* FAQ preview */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow="Common Questions"
            title="Frequently Asked Questions"
            subtitle="A few things patients often ask before their first appointment."
          />
          <div className="max-w-3xl mx-auto mt-14">
            <Accordion items={faqs.slice(0, 4)} />
          </div>
          <div className="flex justify-center mt-10">
            <Button as="a" href="/faq" variant="outline">
              View All FAQs
            </Button>
          </div>
        </div>
      </section>

      {/* Book Appointment CTA */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-clinic bg-clinic-gradient px-8 py-14 md:px-16 md:py-16 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-10 items-center"
          >
            <div className="pointer-events-none absolute -bottom-16 -right-10 opacity-10">
              <Cross size={260} strokeWidth={1} className="text-white" />
            </div>

            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-display font-semibold text-white leading-tight mb-4">
                Book a Consultation
              </h2>
              <p className="text-white/75 text-base md:text-lg mb-8 max-w-lg">
                Appointments can be booked online, or by contacting the clinic
                directly during consultation hours.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button as="a" href="/appointment" variant="ghostLight" icon={CalendarCheck}>
                  Book Appointment
                </Button>
                <Button
                  as="a"
                  href={`tel:${clinic.phone}`}
                  variant="ghostLight"
                  icon={PhoneCall}
                  iconPosition="left"
                >
                  {clinic.phoneDisplay}
                </Button>
              </div>
            </div>

            <div className="relative bg-white/10 border border-white/20 rounded-2xl p-6 backdrop-blur-sm text-white">
              <div className="flex items-start gap-3 mb-5">
                <MapPin size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                <p className="text-sm leading-relaxed">
                  {clinic.addressLines.join(', ')}
                </p>
              </div>
              <div className="h-px bg-white/15 mb-5" />
              <ul className="space-y-3">
                {timings.map((t) => (
                  <li key={t.days} className="flex items-start gap-3 text-sm">
                    <Clock3 size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                    <span>
                      <span className="block font-medium text-white">{t.days}</span>
                      <span className="text-white/65">{t.slots.join(' & ')}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
