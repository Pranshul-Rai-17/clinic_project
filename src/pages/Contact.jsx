import { motion } from 'framer-motion'
import {
  Stethoscope,
  MapPin,
  Phone,
  Building2,
  Clock3,
  PhoneCall,
  Cross,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor, clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

function InfoCard({ icon: Icon, title, index, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: 'easeOut' }}
      whileHover={{ y: -6 }}
      className="group rounded-clinic bg-white border border-clinic-mist p-7 shadow-card hover:shadow-floating transition-shadow duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-clinic-fog flex items-center justify-center mb-5 group-hover:bg-clinic-navy transition-colors duration-300">
        <Icon size={22} strokeWidth={2} className="text-clinic-navy group-hover:text-white transition-colors duration-300" />
      </div>
      <h3 className="text-lg font-display font-semibold text-clinic-navy mb-2">{title}</h3>
      <div className="text-sm md:text-base text-clinic-ink/70 leading-relaxed">{children}</div>
    </motion.div>
  )
}

const mapsQuery = encodeURIComponent(`${clinic.addressLines.join(', ')}`)

export default function Contact() {
  const { language } = useLanguage();
  const t = translations[language];

  useDocumentMeta({
    title: 'Contact Us',
    description:
      'Get in touch with Dr. Pramod Kumar Rai\u2019s clinic in Talpuri, Bhilai — call the clinic directly.',
    path: '/contact',
  })

  return (
    <>
      {/* Intro */}
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
        <div className="container-clinic relative py-16 md:py-24">
          <SectionTitle
            eyebrow={t.getInTouchEyebrow}
            title={t.contactTitle}
            subtitle={t.contactSubtitle}
            align="left"
          />

          <div className="flex flex-wrap gap-4 mt-8">
            <Button as="a" href={`tel:${clinic.phone}`} variant="primary" icon={PhoneCall} iconPosition="left">
              {t.callLabel} {clinic.phoneDisplay}
            </Button>
          </div>
        </div>
      </section>

      {/* Info cards */}
      <section className="bg-white">
        <div className="container-clinic py-16 md:py-24">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <InfoCard icon={Stethoscope} title={doctor.name} index={0}>
              {doctor.qualificationsShort}
              <br />
              {doctor.specializations.join(' • ')}
            </InfoCard>

            <InfoCard icon={MapPin} title={t.addressLabel} index={1}>
              {clinic.addressLines.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </InfoCard>

            <InfoCard icon={Phone} title={t.phoneLabel} index={2}>
              <a href={`tel:${clinic.phone}`} className="hover:text-clinic-navy transition-colors">
                {clinic.phoneDisplay}
              </a>
            </InfoCard>

            <InfoCard icon={Building2} title={t.currentHospitalTitle} index={3}>
              {doctor.hospital.name}
              <br />
              {doctor.hospital.location}
            </InfoCard>

            <InfoCard icon={Clock3} title={t.clinicTimingsLabel} index={4}>
              {timings.map((tm) => (
                <span key={tm.days} className="block mb-1 last:mb-0">
                  <span className="text-clinic-navy font-medium">{tm.days}:</span> {tm.slots.join(' & ')}
                </span>
              ))}
            </InfoCard>
          </div>
        </div>
      </section>

      {/* Call + Map */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* Call the clinic */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="rounded-clinic bg-white border border-clinic-mist shadow-card p-6 md:p-9 lg:self-stretch flex flex-col items-start justify-center"
          >
            <div className="w-12 h-12 rounded-xl bg-clinic-fog flex items-center justify-center mb-5">
              <PhoneCall size={22} strokeWidth={2} className="text-clinic-navy" />
            </div>
            <h3 className="text-2xl font-display font-semibold text-clinic-navy mb-3">{t.trackCall}</h3>
            <p className="text-sm md:text-base text-clinic-ink/70 leading-relaxed mb-6">{t.callClinicDesc}</p>
            <Button as="a" href={`tel:${clinic.phone}`} variant="primary" icon={PhoneCall} iconPosition="left" className="max-[359px]:!px-2 max-[359px]:!tracking-normal">
              {t.callLabel} {clinic.phoneDisplay}
            </Button>
            <div className="w-full border-t border-clinic-mist mt-8 pt-6 text-sm md:text-base text-clinic-ink/70 leading-relaxed">
              <p className="font-label font-semibold text-clinic-navy mb-1">{t.clinicTimingsLabel}</p>
              {timings.map((tm) => (
                <p key={tm.days}>
                  <span className="text-clinic-navy font-medium">{tm.days}:</span> {tm.slots.join(' & ')}
                </p>
              ))}
            </div>
          </motion.div>

          {/* Map */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            className="flex flex-col gap-6"
          >
            <div className="rounded-clinic overflow-hidden border border-clinic-mist shadow-card h-[320px] md:h-[420px]">
              <iframe
                title="Clinic Location"
                src={`https://www.google.com/maps?q=${mapsQuery}&output=embed`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="rounded-clinic bg-clinic-gradient text-white px-7 py-7 flex items-start gap-4">
              <span className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <MapPin size={20} />
              </span>
              <div className="text-sm leading-relaxed">
                <p className="font-label font-semibold mb-1">{t.findingClinicLabel}</p>
                <p className="text-white/75">
                  {clinic.addressLines.join(', ')} {t.findingClinicDescSuffix}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
