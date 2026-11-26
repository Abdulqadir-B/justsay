/**
 * Layered surface card container with 1px low-contrast border and subtle elevation.
 */
export function Card({
  as: Component = 'div',
  variant = 'default',
  padding = 'md',
  interactive = false,
  className = '',
  children,
  ...props
}) {
  const surfaceClasses = {
    default: 'bg-surface-card border border-line shadow-card',
    elevated: 'bg-surface-elevated border border-line shadow-elevated',
    subtle: 'bg-surface-subtle border border-line-subtle',
  }

  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }

  return (
    <Component
      className={[
        'rounded-card transition-colors duration-fast ease-smooth',
        surfaceClasses[variant] ?? surfaceClasses.default,
        paddingClasses[padding] ?? paddingClasses.md,
        interactive ? 'hover:border-line-strong' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </Component>
  )
}

/**
 * Card header layout slot.
 */
export function CardHeader({ className = '', children }) {
  return <div className={`flex items-start justify-between gap-4 ${className}`}>{children}</div>
}

/**
 * Card title typography.
 */
export function CardTitle({ as: Component = 'h2', className = '', children }) {
  return (
    <Component className={`text-body font-semibold text-ink-primary ${className}`}>
      {children}
    </Component>
  )
}

/**
 * Card secondary description text.
 */
export function CardDescription({ className = '', children }) {
  return <p className={`text-body text-ink-secondary ${className}`}>{children}</p>
}
