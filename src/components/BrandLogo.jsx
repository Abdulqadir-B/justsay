import { AudioLines } from 'lucide-react'

const sizeStyles = {
  sm: {
    box: 'h-8 w-8 rounded-control',
    icon: 'h-4 w-4',
    text: 'text-body',
  },
  md: {
    box: 'h-9 w-9 rounded-control',
    icon: 'h-4 w-4',
    text: 'text-body-lg',
  },
  lg: {
    box: 'h-11 w-11 rounded-card',
    icon: 'h-5 w-5',
    text: 'text-heading-sm',
  },
}

/**
 * Brand wordmark and AudioLines icon mark.
 */
export default function BrandLogo({ size = 'sm', showName = true, className = '' }) {
  const styles = sizeStyles[size] ?? sizeStyles.sm

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center border border-line bg-surface-elevated text-accent ${styles.box}`}
      >
        <AudioLines className={styles.icon} strokeWidth={2} />
      </span>
      {showName && (
        <span className={`${styles.text} font-semibold tracking-tight text-ink-primary`}>
          JustSay
        </span>
      )}
    </div>
  )
}
