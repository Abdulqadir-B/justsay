/**
 * Consistent empty and zero-result state container.
 */
export function EmptyState({ icon, title, description, action = null, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface-subtle/60 px-6 py-12 text-center ${className}`}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-control border border-line bg-surface-elevated text-ink-muted"
        >
          {icon}
        </div>
      )}
      <h3 className="text-body font-medium text-ink-primary">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-body text-ink-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
