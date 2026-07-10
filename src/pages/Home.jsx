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
  ExternalLink,
} from 'lucide-react'
import HeroSection from '../components/HeroSection.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import FeatureCard from '../components/FeatureCard.jsx'
import Button from '../components/Button.jsx'
import Accordion from '../components/Accordion.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor, clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const clinicInfoIcons = [MapPin, Phone, Building2, Clock3]

const beforeVisitIcons = [FileText, ScanLine, Pill, Timer, PhoneCall, Smartphone]

export default function Home() {
  const { language } = useLanguage();
  const t = translations[language];

  useDocumentMeta({
    title: 'Urology Clinic in Bhilai',
    description:
      'Dr. Pramod Kumar Rai — consultant urologist, andrologist, and laparoscopic surgeon in Bhilai, Chhattisgarh. Consultation, diagnosis, and treatment information, and appointment booking.',
    path: '/',
  })

  const clinicInfoCards = [
    {
      icon: clinicInfoIcons[0],
      title: t.clinicAddressTitle,
      lines: clinic.addressLines,
    },
    {
      icon: clinicInfoIcons[1],
      title: t.appointmentContactTitle,
      lines: [clinic.phoneDisplay],
    },
    {
      icon: clinicInfoIcons[2],
      title: t.currentHospitalTitle,
      lines: [doctor.hospital.name, doctor.hospital.location],
    },
    {
      icon: clinicInfoIcons[3],
      title: t.consultationHoursTitle,
      lines: timings.flatMap((tm) => [tm.days, ...tm.slots]),
    },
  ]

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
              {t.aboutTheDoctorEyebrow}
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-semibold text-clinic-navy leading-tight">
              {t.aboutHeadingTemplate.replace('{name}', doctor.name)}
            </h2>
            <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
              {t.homeAboutBio}
            </p>
            <Button as="a" href="/about" variant="outline" icon={ArrowRight} className="w-fit">
              {t.readFullProfile}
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
              {t.qualificationsHeading}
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
              {t.areasOfExpertise}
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
            eyebrow={t.areasOfPracticeEyebrow}
            title={t.homeServicesTitle}
            subtitle={t.homeServicesSubtitle}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">
            {t.homeServices.map((service, i) => (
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
              {t.viewAllServices}
            </Button>
          </div>
        </div>
      </section>

      {/* Clinic Information */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow={t.planYourVisitEyebrow}
            title={t.clinicInformationTitle}
            subtitle={t.clinicInformationSubtitle}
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
            eyebrow={t.preparationEyebrow}
            title={t.beforeYourVisitTitle}
            subtitle={t.beforeYourVisitSubtitle}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">
            {t.beforeVisitTips.map((tip, i) => {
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
            eyebrow={t.commonQuestionsEyebrow}
            title={t.faqTitle}
            subtitle={t.homeFaqSubtitle}
          />
          <div className="max-w-3xl mx-auto mt-14">
            <Accordion items={t.faqs.slice(0, 4)} />
          </div>
          <div className="flex justify-center mt-10">
            <Button as="a" href="/faq" variant="outline">
              {t.viewAllFaqs}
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
                {t.bookConsultationHeading}
              </h2>
              <p className="text-white/75 text-base md:text-lg mb-8 max-w-lg">
                {t.bookConsultationDesc}
              </p>
              <div className="flex flex-wrap gap-4">
                <Button as="a" href="/appointment" variant="ghostLight" icon={CalendarCheck}>
                  {t.bookAppointment}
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
                {timings.map((tm) => (
                  <li key={tm.days} className="flex items-start gap-3 text-sm">
                    <Clock3 size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                    <span>
                      <span className="block font-medium text-white">{tm.days}</span>
                      <span className="text-white/65">{tm.slots.join(' & ')}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Find Our Clinic */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col gap-5"
          >
            <span className="eyebrow w-fit">
              <MapPin size={13} strokeWidth={3} />
              {t.findClinicEyebrow}
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-semibold text-clinic-navy leading-tight">
              {t.findClinicTitle}
            </h2>
            <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
              {t.findClinicDescription}
            </p>
            <Button
              as="a"
              href="https://maps.google.com/?q=Lily+416,+Talpuri+A+Block,+Bhilai,+Chhattisgarh"
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              icon={ExternalLink}
              className="w-fit"
            >
              {t.openInGoogleMaps}
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            className="rounded-clinic overflow-hidden border border-clinic-mist shadow-card h-[280px] sm:h-[360px] lg:h-[420px]"
          >
            <iframe
              title="Clinic Location Map"
              src="https://www.google.com/maps?q=Lily+416,+Talpuri+A+Block,+Bhilai,+Chhattisgarh&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </motion.div>
        </div>
      </section>
    </>
  )
}
