import { useId, useReducer } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Phone, Plus } from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import Button from '../components/Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { clinic } from '../data/clinicInfo.js'
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../data/translations";

const EASE = 'duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]'

// Open answers for each history entry, so Back and Forward show the page as it was left.
// Read while drawing: the page has its full height before App.jsx restores the scroll position.
const openOnVisit = new Map()

/** Opens and closes on its own, so the question being tapped never moves. */
function Question({ question, answer, isOpen, onToggle }) {
  const id = useId()

  return (
    <div className="relative border-t border-field/50 last:border-b">
      <span
        aria-hidden="true"
        className={`lead-rule -top-px origin-left transition-transform ${EASE} ${isOpen ? '' : 'scale-x-0'}`}
      />
      <h3 className="text-[1.375rem] leading-snug font-bold">
        <button
          id={`${id}-question`}
          type="button"
          aria-expanded={isOpen}
          aria-controls={`${id}-answer`}
          onClick={onToggle}
          className="w-full min-h-[56px] py-4 md:py-5 flex items-center justify-between gap-6 text-left transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-madder"
        >
          {question}
          <Plus
            size={22}
            aria-hidden="true"
            className={`shrink-0 transition-[transform,color] ${EASE} ${isOpen ? 'rotate-45 text-madder' : ''}`}
          />
        </button>
      </h3>
      {/* Always on the page for aria-controls. `invisible` hides a closed answer from keyboard and screen readers. */}
      <div
        id={`${id}-answer`}
        role="region"
        aria-labelledby={`${id}-question`}
        className={`grid transition-[grid-template-rows,visibility] ${EASE} ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] invisible'}`}
      >
        <div className="overflow-hidden">
          <p className="pb-6 pr-10 max-w-[38rem] text-lg text-muted leading-relaxed">
            {/* Word joiners keep a time range such as 8:00–10:00 on one line. */}
            {answer.replace(/–/g, '\u2060–\u2060')}
          </p>
        </div>
      </div>
    </div>
  )
}

export default function FAQ() {
  const { language } = useLanguage();
  const t = translations[language];
  const { key } = useLocation()
  const [, redraw] = useReducer((n) => n + 1, 0)
  const open = openOnVisit.get(key) ?? []

  const toggle = (id) => {
    const now = openOnVisit.get(key) ?? []
    openOnVisit.set(key, now.includes(id) ? now.filter((x) => x !== id) : [...now, id])
    redraw()
  }

  useDocumentMeta({
    title: 'Frequently Asked Questions',
    description:
      'Answers to common questions about visiting Dr. Pramod Kumar Rai — appointments, consultations, clinic timings, and follow-up care.',
    path: '/faq',
  })

  return (
    <>
      <section className="container-clinic pt-8 md:pt-16 pb-14 md:pb-20">
        <h1 className="about-rise text-[2.25rem] md:text-[3.25rem] leading-[1.15] font-extrabold tracking-[-0.01em] max-w-[40rem]">
          {t.faqTitle}
        </h1>
        <span aria-hidden="true" className="signature-rule block w-10 h-0.5 mt-5 bg-madder" />
        <p className="about-rise-soft mt-4 md:mt-5 text-lg md:text-[1.375rem] md:leading-[1.6] leading-relaxed text-ink max-w-[38rem] [text-wrap:balance]">
          {t.faqPageSubtitle}
        </p>
      </section>

      {t.faqGroups.map((group) => (
        <section
          key={group.id}
          className="container-clinic pb-14 md:pb-24 grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-6 lg:gap-20"
        >
          <SectionTitle title={group.title} />
          <div>
            {/* Known by position, so open answers stay open when the language changes. */}
            {t.faqs.map((faq, i) => faq.group === group.id && (
              <Question
                key={i}
                question={faq.question}
                answer={faq.answer}
                isOpen={open.includes(i)}
                onToggle={() => toggle(i)}
              />
            ))}
          </div>
        </section>
      ))}

      <section className="bg-stone">
        <div className="container-clinic py-14 md:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-16">
          <div>
            <h2 className="text-[1.875rem] leading-tight font-bold">{t.stillHaveQuestionHeading}</h2>
            <p className="mt-2 text-lg leading-relaxed text-muted">{t.stillHaveQuestionDesc}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button as={Link} to="/appointment">{t.bookAppointment}</Button>
            <Button as="a" href={`tel:${clinic.phone}`} variant="outline" icon={Phone} iconPosition="left">
              {clinic.phoneDisplay}
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
