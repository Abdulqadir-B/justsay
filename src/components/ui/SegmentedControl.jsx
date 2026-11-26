/**
 * Segmented control for switching between mutually exclusive views or filters.
 */
export function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel = 'Filter options',
  size = 'md',
  fullWidth = false,
  className = '',
}) {
  const itemHeight = size === 'sm' ? 'min-h-[34px] px-2.5 text-caption' : 'min-h-[38px] px-3 text-body'

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        'inline-flex items-center gap-1 rounded-control border border-line bg-surface p-1',
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={[
              'inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium transition-colors duration-fast ease-smooth cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              fullWidth ? 'flex-1' : '',
              itemHeight,
              isActive
                ? 'bg-surface-elevated text-ink-primary border border-line-strong/60 shadow-sm'
                : 'border border-transparent text-ink-secondary hover:text-ink-primary',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
