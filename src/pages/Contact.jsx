import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Stethoscope,
  MapPin,
  Phone,
  Building2,
  Clock3,
  MessageCircle,
  PhoneCall,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Send,
  User,
  Mail,
  Cross,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { doctor, clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-sm md:text-base text-clinic-ink placeholder:text-clinic-ink/40 focus:outline-none focus:ring-2 focus:ring-clinic-teal/20 transition-colors ${
    hasError ? 'border-red-300 focus:border-red-400' : 'border-clinic-mist focus:border-clinic-teal'
  }`
const labelClass = 'block text-sm font-label font-medium text-clinic-navy mb-1.5'

function FieldError({ message }) {
  if (!message) return null
  return (
    <p className="flex items-center gap-1.5 text-xs text-red-500 mt-1.5">
      <AlertCircle size={13} />
      {message}
    </p>
  )
}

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
      'Get in touch with Dr. Pramod Kumar Rai\u2019s clinic in Talpuri, Bhilai — call, WhatsApp, or send a message directly.',
    path: '/contact',
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: { name: '', phone: '', email: '', message: '' },
  })

  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const onSubmit = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 900))
    setSubmitting(false)
    setSubmitted(true)
    reset()
  }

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
            <Button
              as="a"
              href={`https://wa.me/91${clinic.phone}`}
              target="_blank"
              rel="noopener noreferrer"
              variant="whatsapp"
              icon={MessageCircle}
              iconPosition="left"
            >
              {t.chatWhatsapp}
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

      {/* Form + Map */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* Contact form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="rounded-clinic bg-white border border-clinic-mist shadow-card p-6 md:p-9"
          >
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3 }}
                  className="text-center py-10"
                >
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                    className="mx-auto w-16 h-16 rounded-full bg-clinic-teal/10 flex items-center justify-center mb-5"
                  >
                    <CheckCircle2 size={32} className="text-clinic-teal" />
                  </motion.div>
                  <h3 className="text-xl font-display font-semibold text-clinic-navy mb-2">
                    {t.messageSentTitle}
                  </h3>
                  <p className="text-clinic-ink/70 text-sm md:text-base mb-6">
                    {t.messageSentDesc}
                  </p>
                  <Button variant="outline" onClick={() => setSubmitted(false)}>
                    {t.sendAnotherMessage}
                  </Button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="flex flex-col gap-5"
                >
                  <div>
                    <label className={labelClass} htmlFor="name">
                      <User size={14} className="inline mr-1.5 -mt-0.5" />
                      {t.fullNameLabel}
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder={t.yourNamePlaceholder}
                      className={inputClass(errors.name)}
                      {...register('name', { required: t.enterYourName })}
                    />
                    <FieldError message={errors.name?.message} />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="phone">
                      <Phone size={14} className="inline mr-1.5 -mt-0.5" />
                      {t.mobileNumberLabel}
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      placeholder={t.mobilePlaceholder}
                      className={inputClass(errors.phone)}
                      {...register('phone', {
                        required: t.mobileRequired,
                        pattern: {
                          value: /^[6-9]\d{9}$/,
                          message: t.mobileInvalid,
                        },
                      })}
                    />
                    <FieldError message={errors.phone?.message} />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="email">
                      <Mail size={14} className="inline mr-1.5 -mt-0.5" />
                      {t.emailLabel} <span className="text-clinic-ink/40 font-normal">{t.optionalLabel}</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder={t.emailPlaceholder}
                      className={inputClass(errors.email)}
                      {...register('email', {
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: t.emailInvalid,
                        },
                      })}
                    />
                    <FieldError message={errors.email?.message} />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="message">
                      {t.messageLabel}
                    </label>
                    <textarea
                      id="message"
                      rows={4}
                      placeholder={t.messagePlaceholder}
                      className={`${inputClass(errors.message)} resize-none`}
                      {...register('message', {
                        required: t.messageRequired,
                        minLength: { value: 5, message: t.moreDetailRequired },
                      })}
                    />
                    <FieldError message={errors.message?.message} />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    icon={submitting ? Loader2 : Send}
                    className={`w-full mt-2 ${submitting ? '[&_svg]:animate-spin' : ''}`}
                  >
                    {submitting ? t.sending : t.sendMessage}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>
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
