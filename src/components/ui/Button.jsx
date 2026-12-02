import { forwardRef } from 'react'
import { Loader2 } from 'lucide-react'

const variantClasses = {
  primary:
    'bg-accent text-accent-foreground hover:bg-accent/90 active:bg-accent/85 border border-transparent shadow-sm',
  secondary:
    'bg-surface-elevated text-ink-primary border border-line hover:bg-surface-hover hover:border-line-strong active:bg-surface-elevated',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-elevated hover:text-ink-primary active:bg-surface-hover',
  danger:
    'bg-sentiment-negative/15 text-rose-200 border border-sentiment-negative/30 hover:bg-sentiment-negative/25',
}

const sizeClasses = {
  sm: 'h-9 px-3 text-body gap-1.5',
  md: 'h-10 px-4 text-body gap-2',
  lg: 'h-11 px-5 text-body gap-2',
  icon: 'h-11 w-11 p-0',
}

/**
 * Returns Tailwind utility classes for buttons and button-styled links.
 */
export function buttonStyles({ variant = 'primary', size = 'md', fullWidth = false, className = '' } = {}) {
  return [
    'inline-flex items-center justify-center rounded-control font-medium transition-colors duration-fast ease-smooth',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
    'disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
    variantClasses[variant] ?? variantClasses.primary,
    sizeClasses[size] ?? sizeClasses.md,
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * Reusable Button component supporting variants, sizes, and loading state.
 */
export const Button = forwardRef(function Button(
  {
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
})
