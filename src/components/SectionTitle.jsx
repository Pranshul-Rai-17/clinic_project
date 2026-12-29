/**
 * Section heading, always left-aligned.
 * `light` renders on dark backgrounds.
 */
export default function SectionTitle({ title, subtitle, light = false }) {
  return (
    <div className="max-w-2xl">
      <h2 className={`text-[1.875rem] md:text-[2.75rem] leading-[1.2] font-bold ${light ? 'text-white' : ''}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-3 text-lg leading-relaxed ${light ? 'text-white/80' : 'text-muted'}`}>
          {subtitle}
        </p>
      )}
    </div>
  )
}
