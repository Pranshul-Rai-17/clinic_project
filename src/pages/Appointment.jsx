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
  Cross,
} from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import Modal from '../components/Modal.jsx'
import Skeleton from '../components/Skeleton.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { clinic, timings } from '../data/clinicInfo.js'

const STORAGE_KEY = 'drRaiAppointments'

const weekdaySlots = ['7:30 AM', '8:00 AM', '8:30 AM', '8:00 PM', '8:30 PM', '9:00 PM']
const sundaySlots = ['8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM']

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
      reason: '',
      existingPatient: 'No',
    },
  })

  const [submitting, setSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(true)

  const selectedDate = watch('date')
  const isSunday = selectedDate ? selectedDate.getDay() === 0 : false
  const slotOptions = isSunday ? sundaySlots : weekdaySlots
  const tomorrow = getTomorrow()

  useEffect(() => {
    const t = setTimeout(() => {
      setHistory(loadAppointments())
      setLoadingHistory(false)
    }, 650)
    return () => clearTimeout(t)
  }, [])

  const onSubmit = async (data) => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 900))

    const entry = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      fullName: data.fullName.trim(),
      age: data.age,
      gender: data.gender,
      mobile: data.mobile,
      email: data.email?.trim() || '',
      date: data.date.toISOString(),
      slot: data.slot,
      reason: data.reason.trim(),
      existingPatient: data.existingPatient,
      createdAt: new Date().toISOString(),
    }

    const updated = [entry, ...history]
    saveAppointments(updated)
    setHistory(updated)
    setSubmitting(false)
    setShowSuccess(true)
    reset({
      fullName: '',
      age: '',
      gender: '',
      mobile: '',
      email: '',
      date: null,
      slot: '',
      reason: '',
      existingPatient: 'No',
    })
  }

  const deleteAppointment = (id) => {
    const updated = history.filter((a) => a.id !== id)
    saveAppointments(updated)
    setHistory(updated)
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
            eyebrow="Book a Visit"
            title="Schedule your appointment"
            subtitle="Fill in a few details below. Our front desk will call to confirm your slot before your visit."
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
              We'll take it from here
            </h3>
            <p className="relative text-white/75 text-sm md:text-base leading-relaxed mb-8">
             Please complete the form below to book your appointment. Kindly visit the clinic at your selected date and time.
            </p>

            <div className="relative h-px bg-white/15 mb-7" />

            <div className="relative flex flex-col gap-5">
              <div className="flex items-start gap-3">
                <Clock3 size={19} className="mt-0.5 shrink-0 text-clinic-sky" />
                <div className="text-sm">
                  <p className="font-label font-semibold text-white mb-1">Clinic Timings</p>
                  {timings.map((t) => (
                    <p key={t.days} className="text-white/70 leading-relaxed">
                      <span className="text-white/90">{t.days}:</span> {t.slots.join(' & ')}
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
                  Your information is only used to confirm and manage your
                  appointment.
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
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  placeholder="e.g. Ramesh Sahu"
                  className={inputClass(errors.fullName)}
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'Name looks too short' },
                  })}
                />
                <FieldError message={errors.fullName?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="age">
                  <Hash size={14} className="inline mr-1.5 -mt-0.5" />
                  Age
                </label>
                <input
                  id="age"
                  type="number"
                  placeholder="e.g. 45"
                  className={inputClass(errors.age)}
                  {...register('age', {
                    required: 'Age is required',
                    valueAsNumber: true,
                    min: { value: 1, message: 'Age must be at least 1' },
                    max: { value: 120, message: 'Age must be 120 or below' },
                  })}
                />
                <FieldError message={errors.age?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="gender">
                  <Users size={14} className="inline mr-1.5 -mt-0.5" />
                  Gender
                </label>
                <select
                  id="gender"
                  className={inputClass(errors.gender)}
                  defaultValue=""
                  {...register('gender', { required: 'Please select a gender' })}
                >
                  <option value="" disabled>Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <FieldError message={errors.gender?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="mobile">
                  <Phone size={14} className="inline mr-1.5 -mt-0.5" />
                  Mobile Number
                </label>
                <input
                  id="mobile"
                  type="tel"
                  placeholder="10-digit mobile number"
                  className={inputClass(errors.mobile)}
                  {...register('mobile', {
                    required: 'Mobile number is required',
                    pattern: {
                      value: /^[6-9]\d{9}$/,
                      message: 'Enter a valid 10-digit Indian mobile number',
                    },
                  })}
                />
                <FieldError message={errors.mobile?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  <Mail size={14} className="inline mr-1.5 -mt-0.5" />
                  Email <span className="text-clinic-ink/40 font-normal">(optional)</span>
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className={inputClass(errors.email)}
                  {...register('email', {
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Enter a valid email address',
                    },
                  })}
                />
                <FieldError message={errors.email?.message} />
              </div>

              <div>
                <label className={labelClass} htmlFor="date">
                  <CalendarDays size={14} className="inline mr-1.5 -mt-0.5" />
                  Appointment Date
                </label>
                <Controller
                  control={control}
                  name="date"
                  rules={{ required: 'Please select a date' }}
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
                        placeholderText="Select a future date"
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
                  Preferred Time Slot
                </label>
                <select
                  id="slot"
                  className={inputClass(errors.slot)}
                  defaultValue=""
                  disabled={!selectedDate}
                  {...register('slot', { required: 'Please choose a time slot' })}
                >
                  <option value="" disabled>
                    {selectedDate ? 'Select a slot' : 'Select a date first'}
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
                <label className={labelClass} htmlFor="reason">
                  <Stethoscope size={14} className="inline mr-1.5 -mt-0.5" />
                  Reason for Visit
                </label>
                <textarea
                  id="reason"
                  rows={4}
                  placeholder="Briefly describe your symptoms or concern"
                  className={`${inputClass(errors.reason)} resize-none`}
                  {...register('reason', {
                    required: 'Please share a reason for your visit',
                    minLength: { value: 5, message: 'Please add a little more detail' },
                  })}
                />
                <FieldError message={errors.reason?.message} />
              </div>

              <div className="sm:col-span-2">
                <span className={labelClass}>
                  <UserCheck size={14} className="inline mr-1.5 -mt-0.5" />
                  Existing Patient?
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
                      {opt}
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
              {submitting ? 'Submitting…' : 'Submit Appointment Request'}
            </Button>
          </motion.form>
        </div>
      </section>

      {/* Appointment History */}
      <section className="bg-clinic-fog">
        <div className="container-clinic py-16 md:py-24">
          <SectionTitle
            eyebrow="Saved on This Device"
            title="Appointment History"
            subtitle="Requests submitted from this browser are listed below. You can remove any entry you no longer need."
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
                  No appointments yet — book your first one above.
                </p>
              </div>
            )}

            <AnimatePresence>
              {!loadingHistory &&
                history.map((a, i) => (
                  <motion.div
                    key={a.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.35, delay: i * 0.05, ease: 'easeOut' }}
                    className="relative rounded-clinic bg-white border border-clinic-mist p-6 shadow-card hover:shadow-floating transition-shadow duration-300"
                  >
                    <button
                      onClick={() => deleteAppointment(a.id)}
                      aria-label="Delete appointment"
                      className="absolute top-4 right-4 text-clinic-ink/30 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={17} />
                    </button>

                    <p className="font-display font-semibold text-clinic-navy pr-6">
                      {a.fullName}
                    </p>
                    <p className="text-xs text-clinic-ink/50 mb-3">
                      {a.age} yrs &middot; {a.gender}
                    </p>

                    <div className="flex items-center gap-2 text-sm text-clinic-ink/75 mb-1.5">
                      <CalendarDays size={15} className="text-clinic-teal shrink-0" />
                      {new Date(a.date).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-clinic-ink/75 mb-3">
                      <Clock3 size={15} className="text-clinic-teal shrink-0" />
                      {a.slot}
                    </div>

                    <p className="text-sm text-clinic-ink/70 leading-relaxed mb-4 line-clamp-2">
                      {a.reason}
                    </p>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-label font-semibold px-3 py-1 rounded-full ${
                        a.existingPatient === 'Yes'
                          ? 'bg-clinic-teal/10 text-clinic-teal'
                          : 'bg-clinic-fog text-clinic-ink/60'
                      }`}
                    >
                      <UserCheck size={12} />
                      {a.existingPatient === 'Yes' ? 'Existing Patient' : 'New Patient'}
                    </span>
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        </div>
      </section>

      <Modal open={showSuccess} onClose={() => setShowSuccess(false)} title="Appointment Submitted Successfully">
        Thank you for choosing {clinic.name.split('—')[0].trim()}. 
      </Modal>
    </>
  )
}
