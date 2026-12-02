const variantClasses = {
  default: 'border-line bg-surface-elevated text-ink-secondary',
  accent: 'border-accent/25 bg-accent/10 text-accent',
  positive: 'border-sentiment-positive/25 bg-sentiment-positive/10 text-sentiment-positive',
  neutral: 'border-line bg-surface-elevated text-ink-secondary',
  negative: 'border-sentiment-negative/25 bg-sentiment-negative/10 text-rose-400',
}

/**
 * Compact status or metadata label (12px caption typography).
 */
export function Badge({ variant = 'default', dot = false, dotPulse = false, className = '', children }) {
  const dotColor = {
    default: 'bg-ink-secondary',
    accent: 'bg-accent',
    positive: 'bg-sentiment-positive',
    neutral: 'bg-sentiment-neutral',
    negative: 'bg-sentiment-negative',
  }[variant] ?? 'bg-ink-secondary'

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-caption font-medium',
        variantClasses[variant] ?? variantClasses.default,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${dotColor} ${dotPulse ? 'animate-pulse-live' : ''}`}
        />
      )}
      {children}
    </span>
  )
}
