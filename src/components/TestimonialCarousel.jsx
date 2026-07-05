import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Quote, Star, ChevronLeft, ChevronRight } from 'lucide-react'

const AUTOPLAY_MS = 5000

export default function TestimonialCarousel({ testimonials }) {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef(null)

  const goTo = useCallback(
    (next) => {
      setDirection(next > index || (index === testimonials.length - 1 && next === 0) ? 1 : -1)
      setIndex(next)
    },
    [index, testimonials.length]
  )

  const next = useCallback(() => {
    goTo((index + 1) % testimonials.length)
  }, [goTo, index, testimonials.length])

  const prev = useCallback(() => {
    goTo((index - 1 + testimonials.length) % testimonials.length)
  }, [goTo, index, testimonials.length])

  useEffect(() => {
    if (paused) return undefined
    timerRef.current = setTimeout(next, AUTOPLAY_MS)
    return () => clearTimeout(timerRef.current)
  }, [next, paused])

  const t = testimonials[index]

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Patient testimonials"
    >
      <div className="relative min-h-[280px] md:min-h-[240px] overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.figure
            key={t.name}
            custom={direction}
            initial={(dir) => ({ opacity: 0, x: dir > 0 ? 60 : -60 })}
            animate={{ opacity: 1, x: 0 }}
            exit={(dir) => ({ opacity: 0, x: dir > 0 ? -60 : 60 })}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            className="bg-white/[0.06] border border-white/10 rounded-clinic p-8 md:p-10 backdrop-blur-sm max-w-2xl mx-auto text-center"
          >
            <Quote size={28} className="text-clinic-sky mb-4 mx-auto" strokeWidth={1.75} />

            <div
              className="flex items-center justify-center gap-1 mb-5"
              role="img"
              aria-label={`${t.rating} out of 5 stars`}
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={16}
                  className={i < t.rating ? 'text-clinic-gold fill-clinic-gold' : 'text-white/20'}
                  strokeWidth={1.5}
                />
              ))}
            </div>

            <blockquote className="text-base md:text-lg text-white/85 leading-relaxed mb-6">
              "{t.quote}"
            </blockquote>
            <figcaption className="text-sm">
              <span className="block font-label font-semibold text-white">{t.name}</span>
              <span className="text-white/50">{t.location}</span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center gap-6 mt-8">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous testimonial"
          className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Choose testimonial">
          {testimonials.map((item, i) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show testimonial from ${item.name}`}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2 ${
                i === index ? 'w-6 bg-clinic-sky' : 'w-2 bg-white/25 hover:bg-white/40'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Next testimonial"
          className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
}
