import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const toastVariants = {
  info: { icon: Info, className: 'text-ink-muted' },
  success: { icon: CheckCircle2, className: 'text-sentiment-positive' },
  error: { icon: AlertCircle, className: 'text-sentiment-negative' },
}

/**
 * Floating status toast notification with a variant-specific status icon.
 */
export function Toast({ message, onDismiss, visible = true, variant = 'info' }) {
  if (!visible || !message) return null
  const config = toastVariants[variant] ?? toastVariants.info
  const Icon = config.icon

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-4 z-50 toast-enter no-print"
    >
      <div className="flex items-center gap-2.5 rounded-control border border-line-strong bg-surface-elevated px-3.5 py-2.5 shadow-elevated">
        <Icon className={`h-4 w-4 shrink-0 ${config.className}`} aria-hidden="true" />
        <span className="text-body font-medium text-ink-primary">{message}</span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
