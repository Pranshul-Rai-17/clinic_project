import { motion } from 'framer-motion'
import { Cross } from 'lucide-react'

/**
 * Consistent section heading used across the page.
 * `align` controls text alignment; `light` renders on dark backgrounds.
 */
export default function SectionTitle({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
}) {
  const alignClass =
    align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start'

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`flex flex-col max-w-2xl gap-3 ${alignClass}`}
    >
      {eyebrow && (
        <span
          className={`eyebrow ${light ? 'text-clinic-sky' : 'text-clinic-teal'}`}
        >
          <Cross size={13} strokeWidth={3} />
          {eyebrow}
        </span>
      )}
      <h2
        className={`text-3xl md:text-4xl lg:text-[2.75rem] leading-[1.15] font-display font-semibold ${
          light ? 'text-white' : 'text-clinic-navy'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`text-base md:text-lg leading-relaxed ${
            light ? 'text-white/75' : 'text-clinic-ink/70'
          }`}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  )
}
