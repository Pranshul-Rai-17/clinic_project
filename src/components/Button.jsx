import { forwardRef } from 'react'
import { motion } from 'framer-motion'

const variantStyles = {
  primary:
    'bg-clinic-navy text-white hover:bg-clinic-blue shadow-card',
  accent:
    'bg-clinic-teal text-white hover:bg-[#186f68] shadow-card',
  outline:
    'bg-transparent text-clinic-navy border border-clinic-navy/25 hover:border-clinic-navy/60 hover:bg-clinic-fog',
  ghostLight:
    'bg-white/10 text-white border border-white/30 hover:bg-white/20 backdrop-blur-sm',
  whatsapp:
    'bg-[#25D366] text-white hover:bg-[#1fbd5a] shadow-card',
}

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      as = 'button',
      icon: Icon,
      iconPosition = 'right',
      className = '',
      ...props
    },
    ref
  ) => {
    const Comp = motion[as] ?? motion.button
    const isDisabled = Boolean(props.disabled)

    return (
      <Comp
        ref={ref}
        whileHover={isDisabled ? undefined : { y: -2 }}
        whileTap={isDisabled ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm md:text-base font-label font-semibold tracking-wide transition-colors duration-200 ${
          isDisabled ? 'opacity-60 cursor-not-allowed' : ''
        } ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {Icon && iconPosition === 'left' && <Icon size={18} strokeWidth={2.25} />}
        {children}
        {Icon && iconPosition === 'right' && <Icon size={18} strokeWidth={2.25} />}
      </Comp>
    )
  }
)

Button.displayName = 'Button'
export default Button
