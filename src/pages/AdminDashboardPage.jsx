import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  ArrowUpDown,
  Building2,
  FileDown,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { createClient } from '../lib/supabase.js'
import { exportAdminBusinessesToCsv } from '../lib/csv.js'
import {
  DATE_RANGE_OPTIONS,
  deriveAdminKpis,
  filterAndSortBusinesses,
  getDaysForRange,
} from '../lib/adminAnalytics.js'
import BrandLogo from '../components/BrandLogo.jsx'
import StatCard from '../components/StatCard.jsx'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  Input,
  SegmentedControl,
  Toast,
} from '../components/ui/index.js'

function AdminChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-control border border-line bg-surface-elevated px-3 py-2 text-caption shadow-lg">
      <p className="mb-1 font-medium text-ink-primary">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-ink-secondary">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="capitalize">{entry.name}:</span>
          <span className="font-mono font-semibold text-ink-primary">{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const supabase = useMemo(() => createClient(), [])

  const [authState, setAuthState] = useState('checking') // checking | authorized | forbidden
  const [userEmail, setUserEmail] = useState('')
  const [dateRange, setDateRange] = useState('30d')
  const [includeDemo, setIncludeDemo] = useState(false)

  const [analytics, setAnalytics] = useState(null)
  const [businesses, setBusinesses] = useState([])
  const [loadingData, setLoadingData] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const [toast, setToast] = useState(null)

  const loadAdminData = useCallback(
    async (range = dateRange, withDemo = includeDemo) => {
      setLoadingData(true)
      setErrorMsg('')
      try {
        const pDays = getDaysForRange(range)
        const [analyticsRes, businessesRes] = await Promise.all([
          supabase.rpc('get_admin_platform_analytics', {
            p_days: pDays,
            p_include_demo: withDemo,
          }),
          supabase.rpc('get_admin_businesses_summary', {
            p_include_demo: withDemo,
          }),
        ])

        if (analyticsRes.error) throw analyticsRes.error
        if (businessesRes.error) throw businessesRes.error

        setAnalytics(analyticsRes.data)
        setBusinesses(Array.isArray(businessesRes.data) ? businessesRes.data : [])
      } catch (err) {
        setErrorMsg(err?.message || 'Failed to load admin analytics.')
      } finally {
        setLoadingData(false)
      }
    },
    [dateRange, includeDemo, supabase]
  )

  useEffect(() => {
    let active = true

    async function verifyAdmin() {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (!active) return
      if (userError || !user) {
        navigate('/login', { replace: true })
        return
      }

      setUserEmail(user.email || '')

      const { data: isAdmin, error: adminError } = await supabase.rpc('is_platform_admin')
      if (!active) return

      if (adminError || isAdmin !== true) {
        setAuthState('forbidden')
        setLoadingData(false)
        return
      }

      setAuthState('authorized')
      loadAdminData(dateRange, includeDemo)
    }

    verifyAdmin()
    return () => {
      active = false
    }
    // Initial mount auth verification
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, supabase])

  useEffect(() => {
    if (authState === 'authorized') {
      loadAdminData(dateRange, includeDemo)
    }
  }, [authState, dateRange, includeDemo, loadAdminData])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  function handleSort(column) {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(column)
      setSortDir(column === 'name' ? 'asc' : 'desc')
    }
  }

  const kpis = useMemo(() => deriveAdminKpis(analytics?.totals), [analytics])

  const filteredBusinesses = useMemo(
    () =>
      filterAndSortBusinesses(businesses, {
        query: searchQuery,
        sortBy,
        sortDir,
      }),
    [businesses, searchQuery, sortBy, sortDir]
  )

  function handleExportCsv() {
    if (filteredBusinesses.length === 0) {
      setToast({ message: 'No businesses to export.', variant: 'error' })
      return
    }
    exportAdminBusinessesToCsv(filteredBusinesses)
    setToast({
      message: `Exported ${filteredBusinesses.length} businesses to CSV.`,
      variant: 'success',
    })
  }

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-surface p-6 lg:p-10">
        <div className="mx-auto max-w-7xl">
          <DashboardSkeleton />
        </div>
      </div>
    )
  }

  if (authState === 'forbidden') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <Card variant="default" padding="lg" className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-danger/30 bg-danger/10 text-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-heading-md font-semibold text-ink-primary">Access Denied</h1>
          <p className="mt-2 text-body text-ink-secondary">
            Your account does not have platform administrator permissions.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/dashboard">
              <Button variant="primary" size="md">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Dashboard
              </Button>
            </Link>
            <Button variant="secondary" size="md" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface text-ink-primary">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-line-subtle bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="JustSay home" className="rounded-control">
              <BrandLogo size="sm" />
            </Link>
            <Badge variant="accent" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Badge>
            {userEmail && (
              <span className="hidden text-caption text-ink-muted md:inline">{userEmail}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                My Business
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => loadAdminData(dateRange, includeDemo)}
              disabled={loadingData}
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Title & Filter Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-heading-lg font-semibold tracking-tight text-ink-primary">
              Platform Vitals
            </h1>
            <p className="mt-1 text-body text-ink-secondary">
              Businesses, review volume, ratings, and system activity at a glance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIncludeDemo((prev) => !prev)}
              aria-pressed={includeDemo}
              className={[
                'inline-flex min-h-[36px] items-center gap-2 rounded-control border px-3 py-1.5 text-caption font-medium transition-colors cursor-pointer',
                includeDemo
                  ? 'border-accent/40 bg-accent/10 text-accent'
                  : 'border-line bg-surface-elevated text-ink-secondary hover:text-ink-primary',
              ].join(' ')}
            >
              <span>{includeDemo ? 'Demo Included' : 'Demo Excluded'}</span>
            </button>

            <SegmentedControl
              ariaLabel="Date range"
              value={dateRange}
              onChange={setDateRange}
              options={DATE_RANGE_OPTIONS.map(({ value, label }) => ({ value, label }))}
            />
          </div>
        </div>

        {errorMsg && (
          <Card variant="default" padding="md" className="border-danger/40 bg-danger/10">
            <p className="text-body text-danger">{errorMsg}</p>
          </Card>
        )}

        {loadingData && !analytics ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Top KPI Grid */}
            <section aria-label="Key platform metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Businesses"
                value={kpis.totalBusinesses.toLocaleString()}
                badge={`+${kpis.newBusinesses} new`}
                subtitle={`Joined in ${dateRange === 'all' ? 'all time' : `last ${dateRange}`}`}
                icon={<Building2 className="h-4 w-4" />}
              />
              <StatCard
                title="Active Businesses"
                value={kpis.activeBusinesses.toLocaleString()}
                badge={`${kpis.activePct}% active`}
                subtitle="Received >= 1 review in range"
                progress={kpis.activePct}
                icon={<Users className="h-4 w-4" />}
              />
              <StatCard
                title="Total Reviews"
                value={kpis.totalReviews.toLocaleString()}
                badge={`${kpis.periodReviews} in range`}
                subtitle="Verified voice reviews collected"
                icon={<MessageSquare className="h-4 w-4" />}
              />
              <StatCard
                title="Average Rating"
                value={
                  kpis.periodReviews > 0 ? `${kpis.averageStarRating.toFixed(2)} ★` : '—'
                }
                subtitle={
                  kpis.periodReviews > 0
                    ? `Across ${kpis.periodReviews.toLocaleString()} reviews in range`
                    : 'No reviews in selected range'
                }
                icon={<Star className="h-4 w-4" />}
              />
            </section>

            {/* System & Demo Pulse Strip */}
            <Card variant="default" padding="sm" className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
              <div className="flex flex-wrap items-center gap-6 text-caption text-ink-secondary">
                <span className="flex items-center gap-1.5 font-medium text-ink-primary">
                  <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
                  System Pulse
                </span>
                <span>
                  Demo reviews:{' '}
                  <strong className="font-mono text-ink-primary">
                    {kpis.demoReviewsTotal.toLocaleString()}
                  </strong>{' '}
                  total ({kpis.demoReviewsPeriod} in range)
                </span>
                <span>
                  Rate-limit buckets (24h):{' '}
                  <strong className="font-mono text-ink-primary">
                    {kpis.rateLimitBuckets24h.toLocaleString()}
                  </strong>
                </span>
              </div>
            </Card>

            {/* Charts Grid */}
            <section className="grid gap-6 lg:grid-cols-3">
              {/* Daily Activity Chart */}
              <Card variant="default" padding="md" className="lg:col-span-2">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-body font-semibold text-ink-primary">
                      Daily Reviews & Business Signups
                    </h2>
                    <p className="mt-0.5 text-caption text-ink-muted">
                      Platform growth and review submission activity over time
                    </p>
                  </div>
                  <Badge variant="default">
                    {dateRange === 'all' ? 'Last 90d' : dateRange}
                  </Badge>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.daily_series || []} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f1f24" vertical={false} />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        minTickGap={20}
                        tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        width={32}
                        tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      />
                      <RechartsTooltip
                        content={<AdminChartTooltip />}
                        cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                      />
                      <Bar
                        dataKey="reviews"
                        name="Reviews"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="signups"
                        name="Signups"
                        fill="#38bdf8"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Star Rating Distribution */}
              <Card variant="default" padding="md" className="flex flex-col justify-between">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-body font-semibold text-ink-primary">
                      Rating Distribution
                    </h2>
                    <p className="mt-0.5 text-caption text-ink-muted">
                      Star breakdown in selected range
                    </p>
                  </div>
                  <Star className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </div>

                <div className="flex flex-1 flex-col justify-center space-y-3.5 py-2">
                  {(analytics?.rating_distribution || [])
                    .slice()
                    .reverse()
                    .map((item) => {
                      const pct =
                        kpis.periodReviews > 0
                          ? Math.round((Number(item.count) / kpis.periodReviews) * 100)
                          : 0
                      return (
                        <div key={item.rating} className="space-y-1">
                          <div className="flex items-center justify-between text-caption">
                            <span className="font-mono font-medium text-ink-primary">
                              {item.rating} ★
                            </span>
                            <span className="font-mono text-ink-secondary">
                              {item.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                            <div
                              className="h-full rounded-full bg-accent transition-all duration-slow"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                </div>
              </Card>
            </section>

            {/* Businesses Overview Table (Read-only, No Drill-down) */}
            <Card variant="default" padding="md">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-body font-semibold text-ink-primary">
                    Businesses Overview ({filteredBusinesses.length})
                  </h2>
                  <p className="mt-0.5 text-caption text-ink-muted">
                    Read-only summary of registered businesses and their review vitals
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name or email..."
                      aria-label="Search businesses"
                      className="pl-9"
                    />
                  </div>
                  <Button variant="secondary" size="md" onClick={handleExportCsv}>
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    Export CSV
                  </Button>
                </div>
              </div>

              {filteredBusinesses.length === 0 ? (
                <EmptyState
                  icon={<Building2 className="h-6 w-6" />}
                  title="No businesses found"
                  description={
                    searchQuery
                      ? 'Try clearing your search filter.'
                      : 'Businesses will appear here once users sign up.'
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-body">
                    <thead>
                      <tr className="border-b border-line-subtle text-caption font-medium text-ink-muted">
                        <th className="py-2.5 pr-4">
                          <button
                            type="button"
                            onClick={() => handleSort('name')}
                            className="inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer"
                          >
                            Business <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 pr-4">Owner Email</th>
                        <th className="py-2.5 pr-4">Setup</th>
                        <th className="py-2.5 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('total_reviews')}
                            className="inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer"
                          >
                            Reviews <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('average_star_rating')}
                            className="inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer"
                          >
                            Avg Rating <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('last_review_at')}
                            className="inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer"
                          >
                            Last Review <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleSort('created_at')}
                            className="inline-flex items-center gap-1 hover:text-ink-primary cursor-pointer"
                          >
                            Joined <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-subtle">
                      {filteredBusinesses.map((biz) => (
                        <tr key={biz.id} className="hover:bg-surface-elevated/40">
                          <td className="py-3 pr-4 font-medium text-ink-primary">
                            <div className="flex items-center gap-2">
                              <span className="truncate max-w-[200px]" title={biz.name}>
                                {biz.name}
                              </span>
                              {biz.is_demo && <Badge variant="warning">Demo</Badge>}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-caption text-ink-secondary">
                            {biz.owner_email}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-1.5">
                              <Badge variant={biz.has_logo ? 'accent' : 'default'}>
                                Logo
                              </Badge>
                              <Badge variant={biz.has_custom_prompt ? 'accent' : 'default'}>
                                Prompt
                              </Badge>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums text-ink-primary">
                            {Number(biz.total_reviews ?? 0).toLocaleString()}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums text-ink-primary">
                            {Number(biz.total_reviews) > 0
                              ? `${Number(biz.average_star_rating).toFixed(2)} ★`
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right text-caption text-ink-muted">
                            {formatDate(biz.last_review_at)}
                          </td>
                          <td className="py-3 text-right text-caption text-ink-muted">
                            {formatDate(biz.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </main>

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}
