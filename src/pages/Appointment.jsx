import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { motion, AnimatePresence } from 'framer-motion'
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
  Trash2,
  AlertCircle,
  ShieldCheck,
  CalendarCheck,
  ClipboardList,
  ChevronDown,
  Cross,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import Modal from '../components/Modal.jsx'
import Skeleton from '../components/Skeleton.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { clinic, timings } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const STORAGE_KEY = 'drRaiAppointments'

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

function countWords(text) {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

function formatAppointmentDate(dateStr, locale, withTime = false) {
  const opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
  if (withTime) {
    opts.hour = 'numeric'
    opts.minute = '2-digit'
  }
  return new Date(dateStr).toLocaleString(locale, opts)
}

function DetailRow({ label, value, full = false }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <p className="text-xs font-label font-medium uppercase tracking-wide text-clinic-ink/45 mb-1">
        {label}
      </p>
      <p className="text-sm text-clinic-ink/80 leading-relaxed whitespace-pre-wrap break-words">
        {value}
      </p>
    </div>
  )
}

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-sm md:text-base text-clinic-ink placeholder:text-clinic-ink/40 focus:outline-none focus:ring-2 focus:ring-clinic-teal/20 transition-colors ${hasError ? 'border-red-300 focus:border-red-400' : 'border-clinic-mist focus:border-clinic-teal'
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

function getTomorrow() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 1)
  return d
}

function loadAppointments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveAppointments(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* ignore quota / privacy-mode errors */
  }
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
      existingPatient: 'No',
    },
  })

  const [submitting, setSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [expandedId, setExpandedId] = useState(null)

  const selectedDate = watch('date')
  const isSunday = selectedDate ? selectedDate.getDay() === 0 : false
  const slotOptions = isSunday ? sundaySlots : weekdaySlots
  const tomorrow = getTomorrow()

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

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/appointments"
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch appointments");
        }

        const formattedAppointments = result.appointments.map((appointment) => ({
          id: appointment._id,
          fullName: appointment.patientName,
          age: appointment.age,
          gender: appointment.gender,
          mobile: appointment.phone,
          email: appointment.email,
          date: appointment.appointmentDate,
          slot: appointment.slot || appointment.session,
          reason: appointment.reason,
          existingPatient: appointment.existingPatient ? "Yes" : "No",
          status: appointment.status,
          createdAt: appointment.createdAt,
        }));

        setHistory(formattedAppointments);
      } catch (error) {
        console.error("Error fetching appointments:", error);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchAppointments();
  }, []);

  const onSubmit = async (data) => {
    setSubmitting(true);

    try {
      const finalReason =
        data.reasonType === OTHER_REASON_KEY
          ? data.reasonOther.trim()
          : t.reasonOptions[REASON_KEYS.indexOf(data.reasonType)];

      // Send appointment to backend
      const response = await fetch(
        "http://localhost:5000/api/appointments",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            patientName: data.fullName.trim(),
            age: Number(data.age),
            gender: data.gender,
            phone: data.mobile,
            email: data.email?.trim() || "",
            appointmentDate: data.date.toISOString(),
            slot: data.slot,
            session: data.slot.includes("AM") ? "Morning" : "Evening",
            reason: finalReason,
            existingPatient: data.existingPatient === "Yes",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Appointment booking failed");
      }

      // Keep your existing frontend history functionality
      const entry = {
        id: result.appointment._id,
        fullName: data.fullName.trim(),
        age: data.age,
        gender: data.gender,
        mobile: data.mobile,
        email: data.email?.trim() || "",
        date: data.date.toISOString(),
        slot: data.slot,
        reason: finalReason,
        existingPatient: data.existingPatient,
        status: result.appointment.status,
        createdAt: result.appointment.createdAt,
      };

      setHistory((prev) => [entry, ...prev]);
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
        existingPatient: "No",
      });

    } catch (error) {
      console.error("Appointment booking error:", error);
      alert(error.message || "Something went wrong. Please try again.");

    } finally {
      setSubmitting(false);
    }
  };


  const deleteAppointment = (id) => {
    const updated = history.filter((a) => a.id !== id)
    saveAppointments(updated)
    setHistory(updated)
    setExpandedId((current) => (current === id ? null : current))
  }

  const toggleExpanded = (id) => {
    setExpandedId((current) => (current === id ? null : id))
  }

  return (
    <>
      {/* Intro */}
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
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
      <section className="bg-white">
        <div className="container-clinic py-16 md:py-24 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-12 items-start">
          {/* Left: info panel */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-clinic bg-clinic-gradient text-white px-7 py-9 md:px-9 md:py-10 lg:sticky lg:top-28"
          >
            <div className="pointer-events-none absolute -bottom-14 -right-10 opacity-10">
              <Cross size={220} strokeWidth={1} className="text-white" />
            </div>

            <div className="relative w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-6">
              <CalendarCheck size={28} strokeWidth={2} />
            </div>

            <h3 className="relative text-2xl font-display font-semibold mb-3">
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
                    minLength: { value: 2, message: t.nameTooShort },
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
                        minDate={tomorrow}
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
                        className={`text-xs font-label ${reasonWordCount >= MAX_REASON_WORDS ? 'text-red-500' : 'text-clinic-ink/50'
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
                <span className={labelClass}>
                  <UserCheck size={14} className="inline mr-1.5 -mt-0.5" />
                  {t.existingPatientLabel}
                </span>
                <div className="flex gap-6 mt-1">
                  {['Yes', 'No'].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-clinic-ink/80 cursor-pointer">
                      <input
                        type="radio"
                        value={opt}
                        className="w-4 h-4 accent-clinic-teal"
                        {...register('existingPatient', { required: true })}
                      />
                      {opt === 'Yes' ? t.yes : t.no}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <Button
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

      {/* Appointment History */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-16 md:py-24">
          <SectionTitle
            eyebrow={t.savedOnDeviceEyebrow}
            title={t.appointmentHistoryTitle}
            subtitle={t.appointmentHistorySubtitle}
            align="left"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
            {loadingHistory &&
              [0, 1, 2].map((i) => (
                <div key={i} className="rounded-clinic bg-white border border-clinic-mist p-6 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              ))}

            {!loadingHistory && history.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-3 rounded-clinic bg-white border border-dashed border-clinic-mist p-10 text-center">
                <ClipboardList size={30} className="mx-auto text-clinic-ink/30 mb-3" />
                <p className="text-clinic-ink/60 text-sm md:text-base">
                  {t.noAppointmentsYet}
                </p>
              </div>
            )}

            <AnimatePresence>
              {!loadingHistory &&
                history.map((a, i) => {
                  const isExpanded = expandedId === a.id
                  const locale = language === 'hi' ? 'hi-IN' : 'en-IN'
                  return (
                    <motion.div
                      key={a.id}
                      layout
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ y: -4 }}
                      transition={{ duration: 0.35, delay: i * 0.05, ease: 'easeOut' }}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpanded(a.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          toggleExpanded(a.id)
                        }
                      }}
                      className="relative rounded-clinic bg-white border border-clinic-mist p-6 shadow-card hover:shadow-floating transition-shadow duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-2"
                      aria-label={isExpanded ? t.hideDetailsLabel : t.viewDetailsLabel}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteAppointment(a.id)
                        }}
                        aria-label="Delete appointment"
                        className="absolute top-4 right-4 z-10 text-clinic-ink/30 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={17} />
                      </button>

                      <motion.span
                        aria-hidden="true"
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        className="absolute top-4 right-11 text-clinic-ink/40"
                      >
                        <ChevronDown size={18} />
                      </motion.span>

                      <p className="font-display font-semibold text-clinic-navy pr-16">
                        {a.fullName}
                      </p>

                      <div className="flex items-center gap-2 text-sm text-clinic-ink/75 mt-2 mb-1.5">
                        <CalendarDays size={15} className="text-clinic-teal shrink-0" />
                        {formatAppointmentDate(a.date, locale)}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-clinic-ink/75 mb-4">
                        <Clock3 size={15} className="text-clinic-teal shrink-0" />
                        {a.slot}
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-label font-semibold px-3 py-1 rounded-full bg-clinic-fog text-clinic-ink/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-clinic-teal" />
                        {a.status || t.statusPending}
                      </span>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="mt-4 pt-4 border-t border-clinic-mist grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                              <DetailRow label={t.patientNameLabel} value={a.fullName} />
                              <DetailRow label={t.ageLabel} value={`${a.age} ${t.yearsAbbrev}`} />
                              <DetailRow label={t.genderLabel} value={a.gender} />
                              <DetailRow label={t.phoneNumberLabel} value={a.mobile} />
                              {a.email && <DetailRow label={t.emailLabel} value={a.email} />}
                              <DetailRow label={t.appointmentDateLabel} value={formatAppointmentDate(a.date, locale)} />
                              <DetailRow label={t.preferredTimeLabel} value={a.slot} />
                              <DetailRow
                                label={t.existingPatientDetailLabel}
                                value={a.existingPatient === 'Yes' ? t.yes : t.no}
                              />
                              <DetailRow label={t.reasonForVisitLabel} value={a.reason} full />
                              <DetailRow label={t.statusLabel} value={a.status || t.statusPending} />
                              {a.createdAt && (
                                <DetailRow
                                  label={t.dateSubmittedLabel}
                                  value={formatAppointmentDate(a.createdAt, locale, true)}
                                  full
                                />
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}
            </AnimatePresence>
          </div>
        </div>
      </section>

      <Modal open={showSuccess} onClose={() => setShowSuccess(false)} title={t.appointmentSuccessTitle}>
        {t.thankYouForChoosingTemplate.replace('{name}', clinic.name.split('—')[0].trim())}
      </Modal>
    </>
  )
}
