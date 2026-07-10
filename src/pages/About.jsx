import { motion } from 'framer-motion'
import {
  GraduationCap,
  Stethoscope,
  Syringe,
  Scissors,
  HeartPulse,
  Building2,
  MapPin,
  Target,
  Eye,
  HeartHandshake,
  Cross,
  CalendarCheck,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import FeatureCard from '../components/FeatureCard.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const qualificationIcons = [GraduationCap, GraduationCap, GraduationCap]
const expertiseIcons = [Stethoscope, HeartPulse, Scissors, Syringe]
const missionVisionIcons = [Target, Eye, HeartHandshake]

export default function About() {
  const { language } = useLanguage();
  const t = translations[language];

  useDocumentMeta({
    title: 'About Dr. Pramod Kumar Rai',
    description:
      'MBBS, MS, M.Ch. (Urology) from AIIMS New Delhi. Urologist, andrologist, laparoscopic and transplant surgeon practicing at JLN Hospital, Sector 9, Bhilai.',
    path: '/about',
  })

  const qualificationCards = t.qualificationCards.map((item, i) => ({
    icon: qualificationIcons[i],
    title: item.title,
    description: item.description,
  }))

  const expertiseCards = t.expertiseCards.map((item, i) => ({
    icon: expertiseIcons[i],
    title: item.title,
    description: item.description,
  }))

  const missionVisionCards = t.missionVisionCards.map((item, i) => ({
    icon: missionVisionIcons[i],
    title: item.title,
    description: item.description,
  }))

  return (
    <>
      {/* Intro / Biography */}
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-20 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>

        <div className="container-clinic relative grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-14 items-center py-16 md:py-24 lg:py-28">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative mx-auto lg:mx-0 w-full max-w-sm"
          >
            <div className="absolute -inset-4 rounded-[2rem] bg-clinic-gradient opacity-15 blur-xl animate-pulseSlow" />
            <div className="relative rounded-[2rem] overflow-hidden shadow-floating border-4 border-white">
              <img
                src={doctor.photo}
                alt={`${doctor.name}, ${doctor.specializations[0]}`}
                width="384"
                height="480"
                loading="eager"
                decoding="async"
                className="w-full h-[420px] md:h-[480px] object-cover object-top"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut', delay: 0.15 }}
            className="flex flex-col gap-6 max-w-2xl"
          >
            <span className="eyebrow w-fit">
              <Cross size={13} strokeWidth={3} />
              {t.aboutTheDoctorEyebrow}
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.1rem] font-display font-semibold leading-[1.12] text-clinic-navy">
              {doctor.name}
            </h1>

            <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
              {t.aboutBioPara1Template.replace('{name}', doctor.name)}
            </p>
            <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
              {t.aboutBioPara2}
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <Button as="a" href="/appointment" variant="primary" icon={CalendarCheck}>
                {t.bookAppointment}
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Qualifications */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow={t.academicQualificationsEyebrow}
            title={t.aboutQualTitle}
            subtitle={t.aboutQualSubtitle}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-14">
            {qualificationCards.map((item, i) => (
              <FeatureCard key={item.title} index={i} {...item} />
            ))}
          </div>
        </div>
      </section>

      {/* Areas of Expertise */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow={t.areasOfExpertise}
            title={t.aboutExpertiseTitle}
            subtitle={t.aboutExpertiseSubtitle}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-14">
            {expertiseCards.map((item, i) => (
              <FeatureCard key={item.title} index={i} {...item} />
            ))}
          </div>
        </div>
      </section>

      {/* Current Hospital */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-clinic bg-clinic-gradient px-8 py-12 md:px-16 md:py-14 flex flex-col md:flex-row items-center gap-8 md:gap-12"
          >
            <div className="pointer-events-none absolute -bottom-16 -right-10 opacity-10">
              <Cross size={240} strokeWidth={1} className="text-white" />
            </div>
            <span className="relative w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Building2 size={28} className="text-white" strokeWidth={2} />
            </span>
            <div className="relative">
              <span className="eyebrow text-clinic-sky mb-2 inline-flex">
                <Cross size={13} strokeWidth={3} />
                {t.currentHospitalTitle}
              </span>
              <h2 className="text-2xl md:text-3xl font-display font-semibold text-white mb-2">
                {doctor.hospital.name}
              </h2>
              <p className="flex items-center gap-2 text-white/75 text-base md:text-lg">
                <MapPin size={18} className="text-clinic-sky shrink-0" />
                {doctor.hospital.location}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Mission, Vision, Patient-Centered Care */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-20 md:py-28">
          <SectionTitle
            eyebrow={t.guidingPrinciplesEyebrow}
            title={t.guidingPrinciplesTitle}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14">
            {missionVisionCards.map((item, i) => (
              <FeatureCard key={item.title} index={i} {...item} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
