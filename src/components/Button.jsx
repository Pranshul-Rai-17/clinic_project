import { forwardRef } from 'react'

const variantStyles = {
  primary: 'bg-indigo text-white hover:bg-ink',
  accent: 'bg-indigo text-white hover:bg-ink',
  outline: 'bg-white text-indigo border border-field hover:border-indigo hover:bg-stone',
  ghostLight: 'bg-white text-indigo hover:bg-stone',
}

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      as: Comp = 'button',
      icon: Icon,
      iconPosition = 'right',
      className = '',
      ...props
    },
    ref
  ) => (
    <Comp
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 min-h-[48px] rounded px-6 py-2.5 text-base font-label font-semibold transition-[background-color,border-color,transform] duration-150 ${
        props.disabled ? 'opacity-60 cursor-not-allowed' : 'active:scale-[0.98]'
      } ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {Icon && iconPosition === 'left' && <Icon size={18} strokeWidth={2.25} aria-hidden="true" />}
      {children}
      {Icon && iconPosition === 'right' && <Icon size={18} strokeWidth={2.25} aria-hidden="true" />}
    </Comp>
  )
)

Button.displayName = 'Button'
export default Button
