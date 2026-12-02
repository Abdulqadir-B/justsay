import { X } from 'lucide-react'

/**
 * Floating status toast notification respecting dark surfaces and live emerald cue.
 */
export function Toast({ message, onDismiss, visible = true }) {
  if (!visible || !message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-4 z-50 toast-enter no-print"
    >
      <div className="flex items-center gap-2.5 rounded-control border border-line-strong bg-surface-elevated px-3.5 py-2.5 shadow-elevated">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-accent animate-pulse-live" />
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
