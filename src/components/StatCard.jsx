import { Card } from './ui/index.js'

/**
 * Dashboard KPI card with optional progress bar or multi-segment distribution bar.
 */
export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  badge,
  progress,
  progressColor = 'bg-accent',
  segments = null,
}) {
  return (
    <Card variant="default" padding="md" className="flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption font-medium text-ink-secondary">{title}</p>
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface-elevated text-ink-secondary"
          >
            {icon}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <p className="text-heading-md font-semibold tracking-tight tabular-nums text-ink-primary">
            {value}
          </p>
          {badge && <span className="text-caption font-medium text-ink-secondary">{badge}</span>}
        </div>
      </div>

      <div className="mt-4">
        {Array.isArray(segments) && segments.length > 0 ? (
          <div
            aria-hidden="true"
            className="mb-2 flex h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated"
          >
            {segments.map((seg, idx) =>
              seg.pct > 0 ? (
                <div
                  key={idx}
                  className={`h-full ${seg.color} transition-all duration-slow`}
                  style={{ width: `${Math.min(100, Math.max(0, seg.pct))}%` }}
                />
              ) : null
            )}
          </div>
        ) : typeof progress === 'number' ? (
          <div
            aria-hidden="true"
            className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated"
          >
            <div
              className={`h-full ${progressColor} transition-all duration-slow`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        ) : null}
        {subtitle && <p className="text-caption text-ink-muted">{subtitle}</p>}
      </div>
    </Card>
  )
}
