import { motion } from 'framer-motion'
import {
  Gem,
  Thermometer,
  UserRound,
  Baby,
  Zap,
  Droplets,
  TestTube,
  Activity,
  Stethoscope,
  ClipboardCheck,
  ArrowRight,
  Cross,
  CalendarCheck,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const fullServiceIcons = [
  Gem,
  Thermometer,
  UserRound,
  Baby,
  Zap,
  Droplets,
  TestTube,
  Activity,
  Stethoscope,
  ClipboardCheck,
]

function ServiceCard({ icon: Icon, title, description, index, bookAppointmentLabel }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.08, ease: 'easeOut' }}
      whileHover={{ y: -6 }}
      className="group relative flex flex-col rounded-clinic bg-white border border-clinic-mist p-7 md:p-8 shadow-card hover:shadow-floating transition-shadow duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-clinic-fog flex items-center justify-center mb-5 group-hover:bg-clinic-navy transition-colors duration-300">
        <Icon
          size={22}
          strokeWidth={2}
          className="text-clinic-navy group-hover:text-white transition-colors duration-300"
        />
      </div>
      <h3 className="text-lg md:text-xl font-display font-semibold text-clinic-navy mb-2">
        {title}
      </h3>
      <p className="text-sm md:text-base text-clinic-ink/70 leading-relaxed mb-6 flex-1">
        {description}
      </p>
      <Button
        as="a"
        href="/appointment"
        variant="outline"
        icon={ArrowRight}
        className="!py-2.5 !px-5 text-sm w-fit group-hover:!border-clinic-navy/60"
      >
        {bookAppointmentLabel}
      </Button>
    </motion.div>
  )
}

export default function Services() {
  const { language } = useLanguage();
  const t = translations[language];

  useDocumentMeta({
    title: 'Urology Services',
    description:
      'Kidney stones, UTIs, prostate disorders, male infertility, erectile dysfunction, incontinence, hematuria, and general urology consultations in Bhilai.',
    path: '/services',
  })

  const fullServices = t.fullServices.map((service, i) => ({
    icon: fullServiceIcons[i],
    title: service.title,
    description: service.description,
  }))

  return (
    <>
      {/* Page intro */}
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
        <div className="container-clinic relative py-16 md:py-24">
          <SectionTitle
            eyebrow={t.areasOfPracticeEyebrow}
            title={t.servicesPageTitle}
            subtitle={t.servicesPageSubtitle}
            align="left"
          />
        </div>
      </section>

      {/* Services grid */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fullServices.map((service, i) => (
              <ServiceCard key={service.title} index={i} bookAppointmentLabel={t.bookAppointment} {...service} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-clinic bg-clinic-gradient px-8 py-12 md:px-16 md:py-14 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left"
          >
            <div className="pointer-events-none absolute -bottom-16 -right-10 opacity-10">
              <Cross size={240} strokeWidth={1} className="text-white" />
            </div>
            <div className="relative">
              <h2 className="text-2xl md:text-3xl font-display font-semibold text-white mb-2">
                {t.notSureServiceHeading}
              </h2>
              <p className="text-white/75 text-base md:text-lg">
                {t.notSureServiceDesc}
              </p>
            </div>
            <div className="relative">
              <Button as="a" href="/appointment" variant="ghostLight" icon={CalendarCheck}>
                {t.bookAppointment}
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
