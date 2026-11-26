import { useId } from 'react'

/**
 * Lightweight CSS/ARIA tooltip triggered on hover or keyboard focus.
 */
export function Tooltip({ content, children, className = '' }) {
  const id = useId()

  if (!content) return children

  return (
    <span className={`group/tooltip relative inline-flex ${className}`}>
      <span aria-describedby={id} className="inline-flex">
        {children}
      </span>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 whitespace-nowrap rounded-control border border-line-strong bg-surface-elevated px-2.5 py-1 text-caption font-medium text-ink-primary opacity-0 shadow-elevated transition-opacity duration-fast group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100"
      >
        {content}
      </span>
    </span>
  )
}
