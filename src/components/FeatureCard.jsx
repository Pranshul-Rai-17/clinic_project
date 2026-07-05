import { motion } from 'framer-motion'

/**
 * Generic card used for feature highlights, service previews, and
 * "why choose us" points. Pass any lucide-react icon component.
 */
export default function FeatureCard({ icon: Icon, title, description, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: 'easeOut' }}
      whileHover={{ y: -6 }}
      className="group relative rounded-clinic bg-white border border-clinic-mist p-7 md:p-8 shadow-card hover:shadow-floating transition-shadow duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-clinic-fog flex items-center justify-center mb-5 group-hover:bg-clinic-navy transition-colors duration-300">
        {Icon && (
          <Icon
            size={22}
            strokeWidth={2}
            className="text-clinic-navy group-hover:text-white transition-colors duration-300"
          />
        )}
      </div>
      <h3 className="text-lg md:text-xl font-display font-semibold text-clinic-navy mb-2">
        {title}
      </h3>
      <p className="text-sm md:text-base text-clinic-ink/70 leading-relaxed">
        {description}
      </p>
    </motion.div>
  )
}
