import { forwardRef, useId } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Accessible styled select control matching Input geometry and focus states.
 */
export const Select = forwardRef(function Select(
  { id, label, options = [], className = '', containerClassName = '', children, ...props },
  ref
) {
  const generatedId = useId()
  const selectId = id || generatedId

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={selectId} className="block text-caption font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={[
            'w-full min-h-[42px] appearance-none cursor-pointer rounded-control border border-line bg-surface-elevated',
            'py-2 pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast ease-smooth',
            'hover:border-line-strong focus-visible:outline-none focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {children ||
            options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-surface-elevated text-ink-primary">
                {opt.label}
              </option>
            ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
        />
      </div>
    </div>
  )
})
