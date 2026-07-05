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

const fullServices = [
  {
    icon: Gem,
    title: 'Kidney Stone Treatment',
    description:
      'Diagnosis and management of renal and ureteric stones, from medical therapy to advanced stone-removal procedures.',
  },
  {
    icon: Thermometer,
    title: 'Urinary Tract Infection (UTI)',
    description:
      'Assessment and treatment of recurrent and acute urinary tract infections in men, women, and children.',
  },
  {
    icon: UserRound,
    title: 'Prostate Disorders',
    description:
      'Evaluation and treatment of BPH, prostatitis, and other prostate concerns affecting urinary comfort.',
  },
  {
    icon: Baby,
    title: 'Male Infertility',
    description:
      'Andrological evaluation and treatment planning for men experiencing fertility concerns.',
  },
  {
    icon: Zap,
    title: 'Erectile Dysfunction',
    description:
      'Confidential consultation and evidence-based treatment for erectile and sexual health concerns.',
  },
  {
    icon: Droplets,
    title: 'Urinary Incontinence',
    description:
      'Diagnosis and management of urinary leakage and bladder control conditions.',
  },
  {
    icon: TestTube,
    title: 'Blood in Urine (Hematuria)',
    description:
      'Investigation of hematuria to identify and treat the underlying urological cause.',
  },
  {
    icon: Activity,
    title: 'Kidney & Bladder Diseases',
    description:
      'Comprehensive care for a range of structural and functional kidney and bladder conditions.',
  },
  {
    icon: Stethoscope,
    title: 'General Urology Consultation',
    description:
      'A thorough consultation for any urological symptom or concern, with clear next steps.',
  },
  {
    icon: ClipboardCheck,
    title: 'Follow-up Consultation',
    description:
      'Continued monitoring and treatment review for patients already under care.',
  },
]

function ServiceCard({ icon: Icon, title, description, index }) {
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
        Book Appointment
      </Button>
    </motion.div>
  )
}

export default function Services() {
  useDocumentMeta({
    title: 'Urology Services',
    description:
      'Kidney stones, UTIs, prostate disorders, male infertility, erectile dysfunction, incontinence, hematuria, and general urology consultations in Bhilai.',
    path: '/services',
  })

  return (
    <>
      {/* Page intro */}
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
        <div className="container-clinic relative py-16 md:py-24">
          <SectionTitle
            eyebrow="Areas of Practice"
            title="Urological care, organized around what brings patients in"
            subtitle="Ten focused areas of practice, from routine consultation to specialized surgical concerns — each explained plainly, with a clear next step."
            align="left"
          />
        </div>
      </section>

      {/* Services grid */}
      <section className="bg-white">
        <div className="container-clinic py-20 md:py-28">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fullServices.map((service, i) => (
              <ServiceCard key={service.title} index={i} {...service} />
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
                Not sure which service fits your symptoms?
              </h2>
              <p className="text-white/75 text-base md:text-lg">
                A general consultation is the simplest way to find out.
              </p>
            </div>
            <div className="relative">
              <Button as="a" href="/appointment" variant="ghostLight" icon={CalendarCheck}>
                Book Appointment
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
