import { useCallback, useRef, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { motion } from 'framer-motion'
import {
  User,
  Hash,
  Users,
  Phone,
  Mail,
  CalendarDays,
  Clock3,
  Stethoscope,
  UserCheck,
  Loader2,
  AlertCircle,
  ShieldCheck,
  CalendarCheck,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import Modal from '../components/Modal.jsx'
import TrackingLink from '../components/TrackingLink.jsx'
import Turnstile from '../components/Turnstile.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { api } from '../utils/api.js'
import { indiaDay } from '../utils/indiaDay.js'
import { isAge, isName } from '../utils/patientFields.js'
import { toDateString } from '../utils/toDateString.js'
import { clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const weekdaySlots = ['7:30 AM', '8:00 AM', '8:30 AM', '8:00 PM', '8:30 PM', '9:00 PM']
const sundaySlots = ['8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM']

// Stable keys for the "Reason for Visit" options, in the same order as
// t.reasonOptions (the translated labels). The last key always maps to
// the free-text "Other" option.
const REASON_KEYS = [
  'kidneyStone',
  'uti',
  'prostateProblems',
  'bloodInUrine',
  'difficultyUrinating',
  'kidneyPain',
  'frequentUrination',
  'burningUrination',
  'maleInfertility',
  'erectileDysfunction',
  'followUp',
  'generalConsultation',
  'other',
]
const OTHER_REASON_KEY = 'other'
const MAX_REASON_WORDS = 200

// Replies that need their own message, as translation keys.
const ERROR_MESSAGES = { 403: 'turnstileFailed', 409: 'bookingConflict', 503: 'turnstileUnavailable' }

function countWords(text) {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-sm md:text-base text-clinic-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-indigo/20 transition-colors ${hasError ? 'border-red-600 focus:border-red-700' : 'border-field focus:border-indigo'
  }`

const labelClass = 'block text-sm font-label font-medium text-clinic-navy mb-1.5'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="flex items-center gap-1.5 text-xs text-red-700 mt-1.5">
      <AlertCircle size={13} />
      {message}
    </p>
  )
}

export default function Appointment() {
  const { language } = useLanguage();
  const t = translations[language];

  useDocumentMeta({
    title: 'Book an Appointment',
    description:
      'Schedule a consultation with Dr. Pramod Kumar Rai. Choose a date and time slot, share your details.',
    path: '/appointment',
  })

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
      age: '',
      gender: '',
      mobile: '',
      email: '',
      date: null,
      slot: '',
      reasonType: '',
      reasonOther: '',
      existingPatient: '',
    },
  })

  const [submitting, setSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [trackingToken, setTrackingToken] = useState(null)
  const submitButtonRef = useRef(null)

  const [turnstileToken, setTurnstileToken] = useState(null)
  const [turnstileError, setTurnstileError] = useState(null) // a translation key
  const [turnstileRound, setTurnstileRound] = useState(0)

  const takeTurnstileToken = useCallback((token) => {
    setTurnstileToken(token)
    if (token) setTurnstileError(null)
  }, [])
  const showTurnstileUnavailable = useCallback(() => setTurnstileError('turnstileUnavailable'), [])

  // The button loses focus while it is disabled for sending, so the popup cannot give it back itself.
  const closeSuccess = useCallback(() => {
    setShowSuccess(false)
    submitButtonRef.current?.focus()
  }, [])

  const selectedDate = watch('date')
  const isSunday = selectedDate ? selectedDate.getDay() === 0 : false
  const slotOptions = isSunday ? sundaySlots : weekdaySlots

  const reasonType = watch('reasonType')
  const reasonOtherValue = watch('reasonOther') || ''
  const isOtherReason = reasonType === OTHER_REASON_KEY
  const reasonWordCount = countWords(reasonOtherValue)

  const reasonTypeReg = register('reasonType', { required: t.reasonRequired })
  const reasonOtherReg = register('reasonOther', {
    validate: (value) => {
      if (!isOtherReason) return true
      if (!value || value.trim().length === 0) return t.reasonRequired
      if (countWords(value) < 2) return t.moreDetailRequired
      return true
    },
  })

  const onSubmit = async (data) => {
    if (!turnstileToken) {
      setTurnstileError((error) => error ?? 'turnstileIncomplete');
      return;
    }

    setSubmitting(true);

    try {
      const finalReason =
        data.reasonType === OTHER_REASON_KEY
          ? data.reasonOther.trim()
          : t.reasonOptions[REASON_KEYS.indexOf(data.reasonType)];

      // Send appointment to backend
      const result = await api("/appointments", {
        method: "POST",
        body: {
          patientName: data.fullName.trim(),
          age: Number(data.age),
          gender: data.gender,
          phone: data.mobile,
          email: data.email?.trim() || "",
          appointmentDate: toDateString(data.date),
          slot: data.slot,
          session: data.slot.includes("AM") ? "Morning" : "Evening",
          reason: finalReason,
          existingPatient: data.existingPatient === "Yes",
          turnstileToken,
        },
      });

      setTrackingToken(result.trackingToken);
      setShowSuccess(true);

      reset({
        fullName: "",
        age: "",
        gender: "",
        mobile: "",
        email: "",
        date: null,
        slot: "",
        reasonType: "",
        reasonOther: "",
        existingPatient: "",
      });

    } catch (error) {
      console.error("Appointment booking error:", error);
      alert(t[ERROR_MESSAGES[error.status]] ?? error.message);

    } finally {
      setSubmitting(false);
      setTurnstileRound((round) => round + 1); // the token may be used up, whatever the reply
    }
  };


  return (
    <>
      {/* Intro */}
      <section className="bg-stone">
        <div className="container-clinic relative py-16 md:py-20">
          <SectionTitle
            eyebrow={t.bookAVisitEyebrow}
            title={t.scheduleAppointmentTitle}
            subtitle={t.scheduleAppointmentSubtitle}
            align="left"
          />
        </div>
      </section>

      {/* Form + side panel */}
      <section>
        {/* Stays after the popup closes: the link cannot be shown again. */}
        {trackingToken && (
          <div className="container-clinic pt-12">
            <div className="rounded-clinic border border-line bg-sage p-6 shadow-card [--fog:255_255_255]">
              <h3 className="text-xl font-semibold">{t.trackSaveTitle}</h3>
              <p className="mt-2 text-sm text-clinic-ink/80">
                <strong className="block text-clinic-ink">{t.appointmentPendingStatus}</strong>
                {t.appointmentPendingAdvice}
              </p>
              <p className="mb-4 mt-2 text-sm text-clinic-ink/80">{t.trackSaveDesc}</p>
              <TrackingLink key={trackingToken} token={trackingToken} language={language} />
            </div>
          </div>
        )}
        <div className="container-clinic py-16 md:py-24 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-12 items-start">
          {/* Left: info panel */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-clinic bg-clinic-gradient text-white px-7 py-9 md:px-9 md:py-10 lg:sticky lg:top-28"
          >
            <div className="relative w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-6">
              <CalendarCheck size={28} strokeWidth={2} />
            </div>

            <h3 className="relative text-2xl font-display font-semibold text-white mb-3">
              {t.appointmentPanelHeading}
            </h3>
            <p className="relative text-white/75 text-sm md:text-base leading-relaxed mb-8">
              {t.appointmentPanelDesc}
            </p>

            <div className="relative h-px bg-white/15 mb-7" />

            <div className="relative flex flex-col gap-5">
              <div className="flex items-start gap-3">
                <Clock3 size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                <div className="text-sm">
                  <p className="font-label font-semibold text-white mb-1">{t.clinicTimingsLabel}</p>
                  {timings.map((tm) => (
                    <p key={tm.days} className="text-white/70 leading-relaxed">
                      <span className="text-white/90">{tm.days}:</span> {tm.slots.join(' & ')}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone size={19} className="shrink-0 text-clinic-sky" />
                <a href={`tel:${clinic.phone}`} className="text-sm font-label font-semibold hover:text-clinic-sky transition-colors">
                  {clinic.phoneDisplay}
                </a>
              </div>

              <div className="flex items-start gap-3 pt-1">
                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                <p className="text-xs md:text-sm text-white/70 leading-relaxed">
                  {t.appointmentPrivacyNote}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right: form */}
          <motion.form
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-clinic bg-white border border-clinic-mist shadow-card p-6 md:p-9"
          >
            <h3 className="text-2xl font-display font-semibold mb-6">{t.appointmentFormHeading}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="fullName">
                  <User size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.fullNameLabel}
                </label>
                <input
                  id="fullName"
                  type="text"
                  placeholder={t.fullNamePlaceholder}
                  className={inputClass(errors.fullName)}
                  {...register('fullName', {
                    required: t.fullNameRequired,
                    validate: (value) => isName(value) || t.nameTooShort,
                  })}
                />
                <FieldError message={errors.fullName?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="age">
                  <Hash size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.ageLabel}
                </label>
                <input
                  id="age"
                  type="number"
                  placeholder={t.agePlaceholder}
                  className={inputClass(errors.age)}
                  {...register('age', {
                    required: t.ageRequired,
                    valueAsNumber: true,
                    min: { value: 1, message: t.ageMin },
                    max: { value: 120, message: t.ageMax },
                    validate: (value) => isAge(value) || t.ageWhole,
                  })}
                />
                <FieldError message={errors.age?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="gender">
                  <Users size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.genderLabel}
                </label>
                <select
                  id="gender"
                  className={inputClass(errors.gender)}
                  defaultValue=""
                  {...register('gender', { required: t.genderRequired })}
                >
                  <option value="" disabled>{t.selectGender}</option>
                  <option value="Male">{t.male}</option>
                  <option value="Female">{t.female}</option>
                  <option value="Other">{t.other}</option>
                </select>
                <FieldError message={errors.gender?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="mobile">
                  <Phone size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.mobileNumberLabel}
                </label>
                <input
                  id="mobile"
                  type="tel"
                  placeholder={t.mobilePlaceholder}
                  className={inputClass(errors.mobile)}
                  {...register('mobile', {
                    required: t.mobileRequired,
                    pattern: {
                      value: /^[6-9]\d{9}$/,
                      message: t.mobileInvalid,
                    },
                  })}
                />
                <FieldError message={errors.mobile?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  <Mail size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.emailLabel} <span className="text-muted font-normal">{t.optionalLabel}</span>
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
                <label className={labelClass} htmlFor="date">
                  <CalendarDays size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.appointmentDateLabel}
                </label>
                <Controller
                  control={control}
                  name="date"
                  rules={{ required: t.dateRequired }}
                  render={({ field }) => (
                    <div className="clinic-datepicker">
                      <DatePicker
                        id="date"
                        selected={field.value}
                        onChange={(d) => {
                          field.onChange(d)
                          setValue('slot', '')
                        }}
                        minDate={indiaDay(1)}
                        maxDate={indiaDay(365)}
                        placeholderText={t.selectFutureDate}
                        dateFormat="EEE, d MMM yyyy"
                        className={inputClass(errors.date)}
                        wrapperClassName="w-full"
                        autoComplete="off"
                      />
                    </div>
                  )}
                />
                <FieldError message={errors.date?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="slot">
                  <Clock3 size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.preferredTimeSlotLabel}
                </label>
                <select
                  id="slot"
                  className={inputClass(errors.slot)}
                  defaultValue=""
                  disabled={!selectedDate}
                  {...register('slot', { required: t.slotRequired })}
                >
                  <option value="" disabled>
                    {selectedDate ? t.selectSlot : t.selectDateFirst}
                  </option>
                  {slotOptions.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.slot?.message} />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="reasonType">
                  <Stethoscope size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.reasonForVisitLabel}
                </label>
                <select
                  id="reasonType"
                  className={inputClass(errors.reasonType)}
                  defaultValue=""
                  {...reasonTypeReg}
                  onChange={(e) => {
                    reasonTypeReg.onChange(e)
                    if (e.target.value !== OTHER_REASON_KEY) {
                      setValue('reasonOther', '', { shouldValidate: false })
                    }
                  }}
                >
                  <option value="" disabled>{t.selectReasonPlaceholder}</option>
                  {REASON_KEYS.map((key, i) => (
                    <option key={key} value={key}>
                      {t.reasonOptions[i]}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.reasonType?.message} />

                {isOtherReason && (
                  <div className="mt-4">
                    <textarea
                      id="reasonOther"
                      rows={4}
                      placeholder={t.reasonOtherPlaceholder}
                      className={`${inputClass(errors.reasonOther)} resize-none`}
                      {...reasonOtherReg}
                      onChange={(e) => {
                        const words = e.target.value.split(/\s+/).filter(Boolean)
                        if (words.length > MAX_REASON_WORDS) {
                          e.target.value = words.slice(0, MAX_REASON_WORDS).join(' ')
                        }
                        reasonOtherReg.onChange(e)
                      }}
                    />
                    <div className="flex justify-end mt-1.5">
                      <span
                        className={`text-xs font-label ${reasonWordCount >= MAX_REASON_WORDS ? 'text-red-700' : 'text-muted'
                          }`}
                      >
                        {t.wordsCounterTemplate
                          .replace('{count}', reasonWordCount)
                          .replace('{max}', MAX_REASON_WORDS)}
                      </span>
                    </div>
                    <FieldError message={errors.reasonOther?.message} />
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <span id="existingPatientLabel" className={labelClass}>
                  <UserCheck size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.existingPatientLabel}
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="existingPatientLabel"
                  aria-describedby={errors.existingPatient ? 'existingPatientError' : undefined}
                  aria-required="true"
                  aria-invalid={Boolean(errors.existingPatient)}
                  className="flex gap-6 mt-1"
                >
                  {['Yes', 'No'].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-clinic-ink/80 cursor-pointer">
                      <input
                        type="radio"
                        value={opt}
                        className="w-4 h-4 accent-clinic-teal"
                        {...register('existingPatient', { required: t.existingPatientRequired })}
                      />
                      {opt === 'Yes' ? t.yes : t.no}
                    </label>
                  ))}
                </div>
                <FieldError id="existingPatientError" message={errors.existingPatient?.message} />
              </div>

              <div className="sm:col-span-2">
                <Turnstile
                  key={turnstileRound}
                  language={language}
                  onToken={takeTurnstileToken}
                  onUnavailable={showTurnstileUnavailable}
                />
                <div aria-live="polite">
                  <FieldError message={t[turnstileError]} />
                </div>
              </div>
            </div>

            <Button
              ref={submitButtonRef}
              type="submit"
              variant="primary"
              disabled={submitting}
              icon={submitting ? Loader2 : CalendarCheck}
              className={`w-full mt-8 ${submitting ? '[&_svg]:animate-spin' : ''}`}
            >
              {submitting ? t.submitting : t.submitAppointmentRequest}
            </Button>
          </motion.form>
        </div>
      </section>

      <Modal open={showSuccess} onClose={closeSuccess} title={t.appointmentSuccessTitle}>
        <p>
          <strong className="block text-ink">{t.appointmentPendingStatus}</strong>
          {t.appointmentPendingAdvice}
        </p>
        <p className="mb-4 mt-2">{t.trackSaveDesc}</p>
        {trackingToken && <TrackingLink key={trackingToken} token={trackingToken} language={language} />}
      </Modal>
    </>
  )
}
