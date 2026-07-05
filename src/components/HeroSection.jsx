import { motion } from 'framer-motion'
import { CalendarCheck, PhoneCall, Cross, Check } from 'lucide-react'
import Button from './Button.jsx'
import { doctor } from '../data/clinicInfo.js'

const trustBadges = [
  doctor.qualificationsShort,
  doctor.institute,
  `JLN Hospital, ${doctor.hospital.location}`,
]

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-clinic-fog">
      {/* signature background: oversized medical cross, faint, upper-right */}
      <div className="pointer-events-none absolute -top-16 -right-24 opacity-[0.05] rotate-12 hidden md:block">
        <Cross size={420} strokeWidth={1} className="text-clinic-navy" />
      </div>
      <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-clinic-sky/10 blur-3xl" />

      <div className="container-clinic relative grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-14 lg:gap-10 items-center py-16 md:py-24 lg:py-28">
        {/* Left: copy */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="flex flex-col gap-6 max-w-xl"
        >
          <span className="eyebrow w-fit">
            <Cross size={13} strokeWidth={3} />
            Consultant Urologist &middot; Bhilai
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.1rem] font-display font-semibold leading-[1.15] text-clinic-navy">
            Comprehensive Urological Care in Bhilai
          </h1>

          <p className="text-base md:text-lg text-clinic-ink/70 leading-relaxed">
            {doctor.name} provides consultation, diagnosis and treatment for
            kidney, bladder, prostate, urinary tract and male reproductive
            health conditions. Consultations are available at the private
            clinic as well as Jawaharlal Nehru Hospital (JLN), Sector 9,
            Bhilai.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button as="a" href="/appointment" variant="primary" icon={CalendarCheck}>
              Book Appointment
            </Button>
            <Button
              as="a"
              href="/contact"
              variant="outline"
              icon={PhoneCall}
              iconPosition="left"
            >
              Contact Clinic
            </Button>
          </div>

          <ul className="flex flex-col sm:flex-row flex-wrap gap-x-6 gap-y-2.5 pt-4">
            {trustBadges.map((badge) => (
              <li key={badge} className="flex items-center gap-2 text-sm text-clinic-ink/70">
                <Check size={16} className="text-clinic-teal shrink-0" strokeWidth={2.5} />
                {badge}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Right: doctor photo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.15 }}
          className="relative mx-auto lg:mx-0 w-full max-w-sm"
        >
          <div className="absolute -inset-4 rounded-[2rem] bg-clinic-gradient opacity-15 blur-xl animate-pulseSlow" />
          <div className="relative rounded-[2rem] overflow-hidden shadow-floating border-4 border-white">
            <img
              src={doctor.photo}
              alt={`${doctor.name}, ${doctor.specialty}`}
              width="384"
              height="480"
              loading="eager"
              fetchpriority="high"
              decoding="async"
              className="w-full h-[420px] md:h-[480px] object-cover object-top"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[92%] bg-white rounded-2xl shadow-floating px-5 py-4 flex items-start gap-3"
          >
            <span className="w-10 h-10 rounded-full bg-clinic-fog flex items-center justify-center shrink-0 mt-0.5">
              <Cross size={18} className="text-clinic-navy" strokeWidth={2.25} />
            </span>
            <div className="leading-tight">
              <p className="font-display font-semibold text-clinic-navy text-sm md:text-base">
                {doctor.name}
              </p>
              <p className="text-xs md:text-sm text-clinic-ink/70 mt-1">
                {doctor.qualificationsShort}
              </p>
              <p className="text-[0.7rem] md:text-xs text-clinic-teal font-medium mt-0.5">
                {doctor.institute}
              </p>
              <p className="text-[0.7rem] md:text-xs text-clinic-ink/60 mt-1.5">
                {doctor.specializations[0]} &bull; {doctor.specializations[1]}
                <br />
                Laparoscopic &amp; Transplant Surgeon
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
