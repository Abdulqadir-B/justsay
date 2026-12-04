import { LayoutDashboard, LogOut, MessageSquare, QrCode, Settings, ShieldCheck } from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'
import { Button } from './ui/index.js'

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'share', label: 'Share', icon: QrCode },
  { id: 'settings', label: 'Settings', icon: Settings },
]

/**
 * Responsive dashboard layout shell with desktop left sidebar and mobile top/bottom navigation.
 */
export default function DashboardShell({
  business,
  userEmail,
  activeTab,
  onTabChange,
  reviewCount = 0,
  isAdmin = false,
  LinkComponent,
  onLogout,
  children,
}) {
  const Link = LinkComponent

  return (
    <div className="min-h-screen bg-surface text-ink-primary lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-sidebar lg:shrink-0 lg:flex-col lg:border-r lg:border-line-subtle lg:bg-surface-subtle">
        <div className="flex h-16 items-center border-b border-line-subtle px-5">
          <Link to="/" aria-label="JustSay home" className="rounded-control">
            <BrandLogo size="sm" />
          </Link>
        </div>

        {/* Business Context */}
        {business && (
          <div className="border-b border-line-subtle px-5 py-4">
            <p className="text-caption text-ink-muted">Business</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="truncate text-body font-semibold text-ink-primary" title={business.name}>
                {business.name}
              </p>
            </div>
          </div>
        )}

        {/* Sidebar Navigation */}
        <nav aria-label="Dashboard" className="flex-1 space-y-1 p-3">
          {navItems.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'flex min-h-[44px] w-full items-center justify-between rounded-control px-3 py-2 text-body font-medium transition-colors duration-fast ease-smooth cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  isActive
                    ? 'border border-line bg-surface-elevated text-ink-primary'
                    : 'border border-transparent text-ink-secondary hover:bg-surface-elevated/60 hover:text-ink-primary',
                ].join(' ')}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-accent' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {id === 'reviews' && reviewCount > 0 && (
                  <span className="rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-caption text-ink-secondary">
                    {reviewCount}
                  </span>
                )}
              </button>
            )
          })}

          {isAdmin && (
            <div className="pt-3">
              <div className="mb-2 border-t border-line-subtle" />
              <Link
                to="/admin"
                className="flex min-h-[44px] w-full items-center justify-between rounded-control border border-accent/30 bg-accent/10 px-3 py-2 text-body font-medium text-accent transition-colors duration-fast ease-smooth hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Admin</span>
                </span>
                <span className="rounded-full border border-accent/30 bg-surface px-2 py-0.5 text-caption font-medium text-accent">
                  Vitals
                </span>
              </Link>
            </div>
          )}
        </nav>

        {/* Account Footer */}
        <div className="border-t border-line-subtle p-4">
          {userEmail && (
            <p className="mb-3 truncate text-caption text-ink-muted" title={userEmail}>
              {userEmail}
            </p>
          )}
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={onLogout}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line-subtle bg-surface/90 px-4 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link to="/" aria-label="JustSay home" className="shrink-0 rounded-control">
            <BrandLogo size="sm" showName={false} />
          </Link>
          {business && (
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-body font-semibold text-ink-primary">
                {business.name}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-accent/30 bg-accent/10 px-2.5 py-1 text-caption font-medium text-accent hover:bg-accent/15"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            aria-label="Sign out"
            className="shrink-0"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Sign out</span>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-10">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile dashboard"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line-subtle bg-surface/95 px-2 pt-1 pb-safe backdrop-blur-md lg:hidden"
      >
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-control px-2 py-1.5 text-caption font-medium transition-colors duration-fast cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                isActive ? 'text-accent' : 'text-ink-secondary hover:text-ink-primary',
              ].join(' ')}
            >
              <div className="relative">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {id === 'reviews' && reviewCount > 0 && (
                  <span className="sr-only">({reviewCount} reviews)</span>
                )}
              </div>
              <span>{label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
