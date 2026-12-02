import { forwardRef, useId } from 'react'

/**
 * Accessible form input with optional label, leading icon, trailing action, hint, and error state.
 */
export const Input = forwardRef(function Input(
  {
    id,
    label,
    hint,
    error,
    leftIcon = null,
    rightElement = null,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = error ? `${inputId}-error` : undefined
  const hintId = hint ? `${inputId}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className="block text-caption font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={[
            'w-full min-h-[42px] rounded-control border bg-surface px-3.5 py-2 text-body text-ink-primary placeholder:text-ink-muted',
            'transition-colors duration-fast ease-smooth',
            'focus-visible:outline-none focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent',
            error ? 'border-sentiment-negative/60' : 'border-line hover:border-line-strong',
            leftIcon ? 'pl-9' : '',
            rightElement ? 'pr-11' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1">{rightElement}</div>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-caption text-rose-300" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
})
