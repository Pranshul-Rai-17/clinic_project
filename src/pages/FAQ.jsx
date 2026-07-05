import { motion } from 'framer-motion'
import { CalendarCheck, PhoneCall, Cross } from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Accordion from '../components/Accordion.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { clinic, faqs } from '../data/clinicInfo.js'

export default function FAQ() {
  useDocumentMeta({
    title: 'Frequently Asked Questions',
    description:
      'Answers to common questions about visiting Dr. Pramod Kumar Rai — appointments, consultations, clinic timings, and follow-up care.',
    path: '/faq',
  })

  return (
    <>
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
        <div className="container-clinic relative py-16 md:py-24">
          <SectionTitle
            eyebrow="Frequently Asked Questions"
            title="Answers before you visit"
            subtitle="Common questions from patients, answered plainly. Still unsure about something? Reach out directly and we'll help."
            align="left"
          />
        </div>
      </section>

      <section className="bg-white">
        <div className="container-clinic py-16 md:py-24 max-w-3xl">
          <Accordion items={faqs} defaultOpenIndex={0} />
        </div>
      </section>

      <section className="bg-clinic-fog">
        <div className="container-clinic py-16 md:py-20">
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
                Still have a question?
              </h2>
              <p className="text-white/75 text-base md:text-lg">
                Reach out directly — we're happy to help before you book.
              </p>
            </div>
            <div className="relative flex flex-wrap gap-4 justify-center">
              <Button as="a" href="/appointment" variant="ghostLight" icon={CalendarCheck}>
                Book Appointment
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
          </motion.div>
        </div>
      </section>
    </>
  )
}
