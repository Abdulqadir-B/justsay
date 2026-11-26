/**
 * Subtle surface-matched skeleton placeholder that avoids jarring spinner states.
 */
export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-control bg-surface-elevated/90 ${className}`}
    />
  )
}

/**
 * Full-page dashboard skeleton matching the sidebar + KPI + chart layout.
 */
export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-surface text-ink-primary lg:flex" aria-busy="true" aria-label="Loading dashboard">
      <aside className="hidden lg:flex lg:w-sidebar lg:flex-col lg:border-r lg:border-line-subtle lg:bg-surface-subtle lg:p-5">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="mt-6 h-12 w-full" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </aside>
      <div className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-16 w-full rounded-card" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 w-full rounded-card" />
            <Skeleton className="h-32 w-full rounded-card" />
            <Skeleton className="h-32 w-full rounded-card" />
            <Skeleton className="h-32 w-full rounded-card" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-64 w-full rounded-card" />
            <Skeleton className="h-64 w-full rounded-card" />
          </div>
          <Skeleton className="h-44 w-full rounded-card" />
        </div>
      </div>
    </div>
  )
}

/**
 * Centered mobile-first skeleton for the customer review page.
 */
export function ReviewPageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12" aria-busy="true" aria-label="Loading review page">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-52" />
        </div>
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    </div>
  )
}
