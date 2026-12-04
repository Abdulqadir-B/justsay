'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  generateQrPngDataUrl,
  generateQrSvgString,
  slugifyFilename,
  triggerDownload,
} from '../lib/qr.js'
import { exportReviewsToCsv } from '../lib/csv.js'
import {
  AlertCircle,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Hash,
  Link as LinkIcon,
  MessageSquare,
  Printer,
  QrCode,
  Search,
  Smile,
  Star,
  X,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import DashboardShell from './DashboardShell.jsx'
import StatCard from './StatCard.jsx'
import ReviewFeed from './ReviewFeed.jsx'
import ReviewCard from './ReviewCard.jsx'
import OnboardingCard from './OnboardingCard.jsx'
import BusinessSettingsForm from './BusinessSettingsForm.jsx'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  Input,
  SegmentedControl,
  Select,
  buttonStyles,
} from './ui/index.js'

const PAGE_SIZE = 20

function getSinceIso(dateRange) {
  const days =
    dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : dateRange === '90d' ? 90 : null
  if (!days) return null
  return new Date(Date.now() - days * 86400000).toISOString()
}

function getReviewsPerDay(reviews) {
  const now = new Date()
  const days = []

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dayStr = date.toLocaleDateString('en-US', { weekday: 'short' })
    const dateKey = date.toISOString().split('T')[0]

    const count = reviews.filter((r) => {
      const reviewDate = new Date(r.created_at).toISOString().split('T')[0]
      return reviewDate === dateKey
    }).length

    days.push({ day: dayStr, reviews: count })
  }

  return days
}

function calculateStats(reviews) {
  if (reviews.length === 0) {
    return {
      totalReviews: 0,
      averageSentimentScore: 0,
      averageStarRating: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
    }
  }

  const totalReviews = reviews.length
  const positiveCount = reviews.filter((r) => r.sentiment === 'positive').length
  const neutralCount = reviews.filter((r) => r.sentiment === 'neutral').length
  const negativeCount = reviews.filter((r) => r.sentiment === 'negative').length

  const averageSentimentScore =
    reviews.reduce((sum, r) => sum + (r.sentiment_score ?? 0), 0) / totalReviews
  const averageStarRating =
    reviews.reduce((sum, r) => sum + (r.star_rating ?? 0), 0) / totalReviews

  return {
    totalReviews,
    averageSentimentScore,
    averageStarRating,
    positiveCount,
    neutralCount,
    negativeCount,
  }
}

function getTopKeywords(reviews, limit = 8) {
  const counts = new Map()
  for (const review of reviews) {
    if (!Array.isArray(review.keywords)) continue
    for (const raw of review.keywords) {
      const term = String(raw || '').trim().toLowerCase()
      if (!term) continue
      counts.set(term, (counts.get(term) || 0) + 1)
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([keyword, count]) => ({ keyword, count }))
}

function ChartTooltip({ active, payload, label, unitLabel = 'review' }) {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  return (
    <div className="rounded-control border border-line-strong bg-surface-elevated px-3 py-2 shadow-elevated">
      <p className="text-caption font-medium text-ink-secondary">{label}</p>
      <p className="mt-0.5 font-mono text-body font-semibold text-ink-primary">
        {val} {unitLabel}
        {val !== 1 ? 's' : ''}
      </p>
    </div>
  )
}

export default function DashboardPageContent({
  createSupabaseClient,
  navigate,
  LinkComponent,
  isDev = false,
  showAdminLink = true,
  initialUserEmail = '',
}) {
  const Link = LinkComponent
  const [business, setBusiness] = useState(null)
  const [reviews, setReviews] = useState([])
  const [totalReviewsCount, setTotalReviewsCount] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [exportingCsv, setExportingCsv] = useState(false)
  const [serverStats, setServerStats] = useState(null)
  const [serverKeywords, setServerKeywords] = useState(null)
  const [qrPngUrl, setQrPngUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [noBusinessFound, setNoBusinessFound] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [userEmail, setUserEmail] = useState(initialUserEmail)
  const [siteOrigin, setSiteOrigin] = useState('')
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState('overview') // 'overview' | 'reviews' | 'share' | 'settings'
  const [reviewSearch, setReviewSearch] = useState('')
  const [sentimentFilter, setSentimentFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all') // 'all' | '7d' | '30d' | '90d'
  const [sortBy, setSortBy] = useState('newest')

  useEffect(() => {
    setSiteOrigin(window.location.origin)
  }, [])

  const fetchServerAnalytics = useCallback(async (supabase, businessId, rangeKey) => {
    const sinceIso = getSinceIso(rangeKey)
    try {
      const [statsRes, keywordsRes] = await Promise.all([
        supabase.rpc('get_business_review_stats', {
          p_business_id: businessId,
          p_since: sinceIso,
        }),
        supabase.rpc('get_business_top_keywords', {
          p_business_id: businessId,
          p_since: sinceIso,
          p_limit: 8,
        }),
      ])

      if (!statsRes.error && statsRes.data?.[0]) {
        const row = statsRes.data[0]
        setServerStats({
          totalReviews: Number(row.total_reviews) || 0,
          averageStarRating: Number(row.average_star_rating) || 0,
          averageSentimentScore: Number(row.average_sentiment_score) || 0,
          positiveCount: Number(row.positive_count) || 0,
          neutralCount: Number(row.neutral_count) || 0,
          negativeCount: Number(row.negative_count) || 0,
          weeklyCount: Number(row.weekly_count) || 0,
          dailyCounts: Array.isArray(row.daily_counts) ? row.daily_counts : null,
        })
      } else {
        setServerStats(null)
      }

      if (!keywordsRes.error && Array.isArray(keywordsRes.data)) {
        setServerKeywords(
          keywordsRes.data.map((k) => ({ keyword: k.keyword, count: Number(k.count) || 0 }))
        )
      } else {
        setServerKeywords(null)
      }
    } catch {
      // Fall back to client-computed stats if migration 009 is not yet applied
      setServerStats(null)
      setServerKeywords(null)
    }
  }, [])

  const fetchReviewsPage = useCallback(async (supabase, businessId, rangeKey, offset = 0) => {
    let query = supabase
      .from('reviews')
      .select('*', { count: 'exact' })
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })

    const sinceIso = getSinceIso(rangeKey)
    if (sinceIso) {
      query = query.gte('created_at', sinceIso)
    }

    const { data, count, error } = await query.range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error

    return {
      rows: data ?? [],
      totalCount: typeof count === 'number' ? count : (data ?? []).length,
    }
  }, [])

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    setNoBusinessFound(false)
    try {
      const supabase = createSupabaseClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        navigate('/login')
        return
      }
      setUserEmail(user.email ?? '')

      const [{ data: bizData, error: bizError }, { data: adminFlag }] = await Promise.all([
        supabase
          .from('businesses')
          .select('*')
          .eq('owner_email', user.email)
          .maybeSingle(),
        supabase.rpc('is_platform_admin'),
      ])

      setIsAdmin(adminFlag === true)

      if (bizError) {
        throw bizError
      }

      if (!bizData) {
        setNoBusinessFound(true)
        return
      }

      setNoBusinessFound(false)
      setBusiness(bizData)

      const [{ rows, totalCount }] = await Promise.all([
        fetchReviewsPage(supabase, bizData.id, dateRange, 0),
        fetchServerAnalytics(supabase, bizData.id, dateRange),
      ])

      setReviews(rows)
      setTotalReviewsCount(totalCount)
    } catch (err) {
      if (isDev) {
        console.error('Dashboard load error:', err)
      }
      setLoadError('Unable to load your dashboard right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [
    createSupabaseClient,
    isDev,
    navigate,
    dateRange,
    fetchReviewsPage,
    fetchServerAnalytics,
  ])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const handleLoadMore = useCallback(async () => {
    if (!business?.id || loadingMore) return
    setLoadingMore(true)
    try {
      const supabase = createSupabaseClient()
      const { rows, totalCount } = await fetchReviewsPage(
        supabase,
        business.id,
        dateRange,
        reviews.length
      )
      setReviews((prev) => {
        const existingIds = new Set(prev.map((r) => r.id))
        return [...prev, ...rows.filter((r) => !existingIds.has(r.id))]
      })
      setTotalReviewsCount(totalCount)
    } catch (err) {
      if (isDev) {
        console.error('Load more reviews error:', err)
      }
    } finally {
      setLoadingMore(false)
    }
  }, [
    business?.id,
    createSupabaseClient,
    dateRange,
    fetchReviewsPage,
    isDev,
    loadingMore,
    reviews.length,
  ])

  const handleLogout = useCallback(async () => {
    const supabase = createSupabaseClient()
    await supabase.auth.signOut()
    navigate('/login')
  }, [createSupabaseClient, navigate])

  const handleNewReview = useCallback(
    (review) => {
      setReviews((prev) => [review, ...prev.filter((r) => r.id !== review.id)])
      setTotalReviewsCount((c) => c + 1)
      if (business?.id) {
        const supabase = createSupabaseClient()
        fetchServerAnalytics(supabase, business.id, dateRange)
      }
    },
    [business?.id, createSupabaseClient, dateRange, fetchServerAnalytics]
  )

  const clientStats = useMemo(() => calculateStats(reviews), [reviews])
  const stats = serverStats ?? clientStats
  const clientChartData = useMemo(() => getReviewsPerDay(reviews), [reviews])
  const chartData = serverStats?.dailyCounts ?? clientChartData
  const totalWeeklyReviews = useMemo(
    () =>
      serverStats?.weeklyCount ??
      chartData.reduce((sum, d) => sum + (Number(d.reviews) || 0), 0),
    [serverStats?.weeklyCount, chartData]
  )
  const clientTopKeywords = useMemo(() => getTopKeywords(reviews), [reviews])
  const topKeywords = serverKeywords ?? clientTopKeywords

  const sentimentChartData = useMemo(
    () => [
      { label: 'Positive', count: stats.positiveCount, color: '#22c55e' },
      { label: 'Neutral', count: stats.neutralCount, color: '#a1a1aa' },
      { label: 'Negative', count: stats.negativeCount, color: '#f43f5e' },
    ],
    [stats.negativeCount, stats.neutralCount, stats.positiveCount]
  )

  const reviewUrl =
    business && siteOrigin ? `${siteOrigin}/review/${business.id}` : ''

  useEffect(() => {
    let active = true
    if (!reviewUrl) {
      setQrPngUrl('')
      return
    }
    generateQrPngDataUrl(reviewUrl, 600)
      .then((url) => {
        if (active) setQrPngUrl(url)
      })
      .catch(() => {
        if (active) setQrPngUrl('')
      })
    return () => {
      active = false
    }
  }, [reviewUrl])

  const handleDownloadQrPng = useCallback(() => {
    if (!qrPngUrl) return
    triggerDownload(qrPngUrl, `${slugifyFilename(business?.name)}-qr.png`)
  }, [qrPngUrl, business?.name])

  const handleDownloadQrSvg = useCallback(async () => {
    if (!reviewUrl) return
    const svgString = await generateQrSvgString(reviewUrl)
    if (!svgString) return
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    triggerDownload(url, `${slugifyFilename(business?.name)}-qr.svg`)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [reviewUrl, business?.name])

  const handleExportCsv = useCallback(async () => {
    if (!business?.id || exportingCsv) return
    setExportingCsv(true)
    try {
      const supabase = createSupabaseClient()
      let query = supabase
        .from('reviews')
        .select('created_at, star_rating, sentiment, sentiment_score, keywords, transcript')
        .eq('business_id', business.id)
        .order('created_at', { ascending: false })
        .limit(5000)

      const sinceIso = getSinceIso(dateRange)
      if (sinceIso) {
        query = query.gte('created_at', sinceIso)
      }
      if (sentimentFilter !== 'all') {
        query = query.eq('sentiment', sentimentFilter)
      }

      const { data, error } = await query
      if (error) throw error

      const rowsToExport = (data ?? []).filter((r) => {
        if (!reviewSearch.trim()) return true
        const text = `${r.transcript || ''} ${(r.keywords || []).join(' ')}`.toLowerCase()
        return text.includes(reviewSearch.toLowerCase().trim())
      })

      exportReviewsToCsv(rowsToExport, business.name)
    } catch (err) {
      if (isDev) {
        console.error('CSV export error:', err)
      }
    } finally {
      setExportingCsv(false)
    }
  }, [
    business?.id,
    business?.name,
    createSupabaseClient,
    dateRange,
    isDev,
    sentimentFilter,
    reviewSearch,
    exportingCsv,
  ])

  const handleCopy = useCallback(() => {
    if (!reviewUrl) return
    navigator.clipboard.writeText(reviewUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [reviewUrl])

  const handleKeywordClick = useCallback((keyword) => {
    setReviewSearch(keyword)
    setActiveTab('reviews')
  }, [])

  const clearReviewFilters = useCallback(() => {
    setReviewSearch('')
    setSentimentFilter('all')
    setDateRange('all')
  }, [])

  const filteredReviews = useMemo(() => {
    const now = Date.now()
    const rangeMs =
      dateRange === '7d'
        ? 7 * 86400000
        : dateRange === '30d'
          ? 30 * 86400000
          : dateRange === '90d'
            ? 90 * 86400000
            : null

    const result = reviews.filter((r) => {
      const matchesSentiment = sentimentFilter === 'all' || r.sentiment === sentimentFilter
      const text = `${r.transcript || ''} ${(r.keywords || []).join(' ')}`.toLowerCase()
      const matchesSearch = !reviewSearch.trim() || text.includes(reviewSearch.toLowerCase().trim())
      const matchesDate =
        rangeMs === null || now - new Date(r.created_at).getTime() <= rangeMs
      return matchesSentiment && matchesSearch && matchesDate
    })

    if (sortBy === 'highest_rating') {
      result.sort((a, b) => (b.star_rating ?? 0) - (a.star_rating ?? 0))
    } else if (sortBy === 'lowest_rating') {
      result.sort((a, b) => (a.star_rating ?? 0) - (b.star_rating ?? 0))
    } else if (sortBy === 'highest_sentiment') {
      result.sort((a, b) => (b.sentiment_score ?? 0) - (a.sentiment_score ?? 0))
    } else {
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    }

    return result
  }, [reviews, sentimentFilter, reviewSearch, dateRange, sortBy])

  if (loading) {
    return <DashboardSkeleton />
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4">
        <Card variant="default" padding="lg" className="w-full max-w-md text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-card border border-sentiment-negative/30 bg-sentiment-negative/10 text-rose-300">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-heading-sm font-semibold text-ink-primary">
            Dashboard unavailable
          </h1>
          <p className="mt-2 text-body text-ink-secondary">{loadError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="primary" size="md" onClick={fetchDashboardData}>
              Try again
            </Button>
            <Button variant="secondary" size="md" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  if (noBusinessFound) {
    return (
      <div className="min-h-screen bg-surface">
        {isAdmin && showAdminLink && (
          <div className="border-b border-line-subtle bg-surface-subtle px-4 py-3 text-center">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-control border border-accent/30 bg-accent/10 px-3 py-1.5 text-caption font-medium text-accent hover:bg-accent/15"
            >
              Open Admin Analytics Dashboard →
            </Link>
          </div>
        )}
        <OnboardingCard
          userEmail={userEmail}
          createSupabaseClient={createSupabaseClient}
          onCreated={(b) => {
            setBusiness(b)
            setNoBusinessFound(false)
          }}
        />
      </div>
    )
  }

  const positivePct =
    stats.totalReviews > 0 ? Math.round((stats.positiveCount / stats.totalReviews) * 100) : 0
  const neutralPct =
    stats.totalReviews > 0 ? Math.round((stats.neutralCount / stats.totalReviews) * 100) : 0
  const negativePct =
    stats.totalReviews > 0 ? Math.round((stats.negativeCount / stats.totalReviews) * 100) : 0

  const hasActiveFilters = Boolean(reviewSearch) || sentimentFilter !== 'all' || dateRange !== 'all'
  const dateRangeLabel =
    dateRange === '7d'
      ? 'Last 7 days'
      : dateRange === '30d'
        ? 'Last 30 days'
        : dateRange === '90d'
          ? 'Last 90 days'
          : ''

  const hasMoreReviews = reviews.length < totalReviewsCount

  return (
    <DashboardShell
      business={business}
      userEmail={userEmail}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      reviewCount={totalReviewsCount || reviews.length}
      isAdmin={isAdmin && showAdminLink}
      onLogout={handleLogout}
      LinkComponent={LinkComponent}
    >
      {/* ─── TAB 1: OVERVIEW ─── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
                Overview
              </h1>
              <p className="mt-1 text-body text-ink-secondary">
                Live voice review activity and sentiment for {business?.name}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Overview date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                options={[
                  { value: 'all', label: 'All time' },
                  { value: '7d', label: 'Last 7 days' },
                  { value: '30d', label: 'Last 30 days' },
                  { value: '90d', label: 'Last 90 days' },
                ]}
              />
              <Button
                variant="secondary"
                size="md"
                loading={exportingCsv}
                disabled={stats.totalReviews === 0}
                onClick={handleExportCsv}
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </Button>
            </div>
          </header>

          {/* Review Link Banner */}
          <Card variant="default" padding="sm" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-line bg-surface-elevated text-accent">
                <LinkIcon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-caption font-medium text-ink-secondary">Customer review link</p>
                <p className="mt-0.5 truncate font-mono text-body text-ink-primary">{reviewUrl}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={`${reviewUrl}?preview=true`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: 'secondary', size: 'sm' })}
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Preview
              </a>
              <Button variant={copied ? 'secondary' : 'primary'} size="sm" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy link
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total reviews"
              value={stats.totalReviews.toString()}
              subtitle={
                stats.totalReviews > 0
                  ? 'All transcribed voice reviews'
                  : 'Waiting for first review'
              }
              icon={<MessageSquare className="h-4 w-4" />}
            />

            <StatCard
              title="Average rating"
              value={stats.totalReviews > 0 ? stats.averageStarRating.toFixed(1) : 'N/A'}
              badge={stats.totalReviews > 0 ? '/ 5.0' : null}
              subtitle={
                stats.totalReviews > 0
                  ? `Across ${stats.totalReviews} voice review${stats.totalReviews === 1 ? '' : 's'}`
                  : 'No ratings recorded yet'
              }
              icon={<Star className="h-4 w-4 text-amber-400" />}
              progress={stats.totalReviews > 0 ? (stats.averageStarRating / 5) * 100 : 0}
              progressColor="bg-amber-400"
            />

            <StatCard
              title="Sentiment split"
              value={stats.totalReviews > 0 ? `${positivePct}%` : 'N/A'}
              badge={stats.totalReviews > 0 ? 'positive' : null}
              subtitle={
                stats.totalReviews > 0
                  ? `${stats.positiveCount} pos · ${stats.neutralCount} neu · ${stats.negativeCount} neg`
                  : 'Based on customer tone'
              }
              icon={<Smile className="h-4 w-4" />}
              segments={
                stats.totalReviews > 0
                  ? [
                      { pct: positivePct, color: 'bg-sentiment-positive' },
                      { pct: neutralPct, color: 'bg-sentiment-neutral' },
                      { pct: negativePct, color: 'bg-sentiment-negative' },
                    ]
                  : null
              }
            />

            <StatCard
              title="Reviews this week"
              value={totalWeeklyReviews.toString()}
              badge="Last 7 days"
              subtitle={
                totalWeeklyReviews > 0
                  ? `Avg sentiment ${Math.round(stats.averageSentimentScore * 100)}/100`
                  : 'None recorded in the past 7 days'
              }
              icon={<Calendar className="h-4 w-4" />}
            />
          </div>

          {/* Charts + Top Keywords */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Reviews Over Time */}
            <Card variant="default" padding="md">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-body font-semibold text-ink-primary">Reviews over time</h2>
                  <p className="mt-0.5 text-caption text-ink-muted">
                    Daily volume across the last 7 days
                  </p>
                </div>
                <Badge variant="default">7 days</Badge>
              </div>

              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barCategoryGap="24%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f1f24" vertical={false} />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      width={28}
                    />
                    <RechartsTooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                    />
                    <Bar dataKey="reviews" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Sentiment Distribution */}
            <Card variant="default" padding="md">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-body font-semibold text-ink-primary">Sentiment distribution</h2>
                  <p className="mt-0.5 text-caption text-ink-muted">
                    Breakdown of positive, neutral, and negative feedback
                  </p>
                </div>
                {stats.totalReviews > 0 && (
                  <span className="font-mono text-caption text-ink-secondary">
                    Avg {Math.round(stats.averageSentimentScore * 100)}/100
                  </span>
                )}
              </div>

              {stats.totalReviews === 0 ? (
                <div className="flex h-52 items-center justify-center rounded-control border border-dashed border-line bg-surface-subtle/50 text-body text-ink-muted">
                  Sentiment breakdown appears after your first review.
                </div>
              ) : (
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={sentimentChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                      barCategoryGap="26%"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f1f24" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        width={68}
                        tick={{ fill: '#f4f4f5', fontSize: 12 }}
                      />
                      <RechartsTooltip
                        content={<ChartTooltip />}
                        cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                      />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>
                        {sentimentChartData.map((entry) => (
                          <Cell key={entry.label} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Top Keywords & Recent Feed */}
          <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Top Keywords */}
            <Card variant="default" padding="md" className="h-fit lg:sticky lg:top-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-body font-semibold text-ink-primary">Top keywords</h2>
                  <p className="mt-0.5 text-caption text-ink-muted">
                    Select a keyword to filter matching reviews
                  </p>
                </div>
                <Hash className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              </div>

              {topKeywords.length === 0 ? (
                <div className="rounded-control border border-dashed border-line bg-surface-subtle/50 p-6 text-center text-body text-ink-muted">
                  Recurring themes will appear here once reviews arrive.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {topKeywords.map(({ keyword, count }) => {
                    const maxCount = topKeywords[0].count || 1
                    const widthPct = Math.round((count / maxCount) * 100)
                    return (
                      <li key={keyword}>
                        <button
                          type="button"
                          onClick={() => handleKeywordClick(keyword)}
                          className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-control border border-transparent p-2 text-left transition-colors hover:border-line hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <div className="flex items-center justify-between gap-2 text-body">
                            <span className="font-medium text-ink-primary group-hover:text-accent">
                              #{keyword}
                            </span>
                            <span className="font-mono text-caption tabular-nums text-ink-secondary">
                              {count}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                            <div
                              className="h-full rounded-full bg-accent/80"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {/* Recent Feed */}
            <Card variant="default" padding="md" className="h-fit">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-body font-semibold text-ink-primary">Recent reviews</h2>
                </div>
                {reviews.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab('reviews')}>
                    View all ({totalReviewsCount || reviews.length})
                  </Button>
                )}
              </div>

              {business && (
                <ReviewFeed
                  businessId={business.id}
                  createSupabaseClient={createSupabaseClient}
                  initialReviews={reviews.slice(0, 3)}
                  onNewReview={handleNewReview}
                  onKeywordClick={handleKeywordClick}
                  emptyAction={
                    <Button variant="primary" size="md" onClick={() => setActiveTab('share')}>
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      Get QR &amp; review link
                    </Button>
                  }
                />
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ─── TAB 2: REVIEWS ─── */}
      {activeTab === 'reviews' && (
        <div className="space-y-5">
          <header className="flex flex-col gap-3 border-b border-line-subtle pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
                Reviews
              </h1>
              <p className="mt-1 text-body text-ink-secondary">
                Showing {filteredReviews.length} of {totalReviewsCount || reviews.length} voice review
                {(totalReviewsCount || reviews.length) === 1 ? '' : 's'}.
              </p>
            </div>
            <Button
              variant="secondary"
              size="md"
              loading={exportingCsv}
              disabled={(totalReviewsCount || reviews.length) === 0}
              onClick={handleExportCsv}
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </Button>
          </header>

          {/* Filters */}
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <Input
              type="text"
              value={reviewSearch}
              onChange={(e) => setReviewSearch(e.target.value)}
              placeholder="Search transcripts or keywords..."
              aria-label="Search reviews"
              leftIcon={<Search className="h-4 w-4" />}
              rightElement={
                reviewSearch ? (
                  <button
                    type="button"
                    onClick={() => setReviewSearch('')}
                    aria-label="Clear search"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-ink-primary"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null
              }
            />

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <SegmentedControl
                ariaLabel="Filter by sentiment"
                value={sentimentFilter}
                onChange={setSentimentFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'positive', label: 'Positive' },
                  { value: 'neutral', label: 'Neutral' },
                  { value: 'negative', label: 'Negative' },
                ]}
              />

              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Select
                  aria-label="Filter by date range"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  options={[
                    { value: 'all', label: 'All time' },
                    { value: '7d', label: 'Last 7 days' },
                    { value: '30d', label: 'Last 30 days' },
                    { value: '90d', label: 'Last 90 days' },
                  ]}
                />

                <Select
                  aria-label="Sort reviews"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  options={[
                    { value: 'newest', label: 'Newest first' },
                    { value: 'highest_rating', label: 'Highest rated' },
                    { value: 'lowest_rating', label: 'Lowest rated' },
                    { value: 'highest_sentiment', label: 'Highest sentiment' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Active Filters */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 text-caption">
              <span className="text-ink-muted">Active filters:</span>
              {reviewSearch && (
                <button
                  type="button"
                  onClick={() => setReviewSearch('')}
                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 py-0.5 text-ink-primary hover:border-line-strong"
                >
                  <span>&ldquo;{reviewSearch}&rdquo;</span>
                  <X className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              )}
              {sentimentFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSentimentFilter('all')}
                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 py-0.5 capitalize text-ink-primary hover:border-line-strong"
                >
                  <span>{sentimentFilter}</span>
                  <X className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              )}
              {dateRange !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDateRange('all')}
                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 py-0.5 text-ink-primary hover:border-line-strong"
                >
                  <span>{dateRangeLabel}</span>
                  <X className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              )}
              <Button variant="ghost" size="sm" onClick={clearReviewFilters}>
                Clear all
              </Button>
            </div>
          )}

          {/* Review Cards or Empty State */}
          {reviews.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="No reviews collected yet"
              description="Once customers record a 15-second voice review through your link or QR code, their responses will show up here."
              action={
                <Button variant="primary" size="md" onClick={() => setActiveTab('share')}>
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  Share review link
                </Button>
              }
            />
          ) : filteredReviews.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching reviews"
              description="Try clearing your search query, sentiment filter, or date range."
              action={
                <Button variant="secondary" size="md" onClick={clearReviewFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3">
                {filteredReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    onKeywordClick={handleKeywordClick}
                  />
                ))}
              </div>
              {hasMoreReviews && (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="secondary"
                    size="md"
                    loading={loadingMore}
                    onClick={handleLoadMore}
                  >
                    {loadingMore
                      ? 'Loading more...'
                      : `Load more (${totalReviewsCount - reviews.length} remaining)`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: SHARE ─── */}
      {activeTab === 'share' && (
        <div className="mx-auto max-w-3xl space-y-6">
          <header className="no-print border-b border-line-subtle pb-4">
            <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
              Share &amp; QR code
            </h1>
            <p className="mt-1 text-body text-ink-secondary">
              Share your link or print the QR card so customers can leave a {business?.review_length_seconds || 15}-second voice review.
            </p>
          </header>

          {/* Direct Link Card */}
          <Card variant="default" padding="lg" className="no-print space-y-4">
            <div>
              <label htmlFor="direct-review-url" className="block text-caption font-medium text-ink-secondary">
                Direct review URL
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="direct-review-url"
                  type="text"
                  readOnly
                  value={reviewUrl}
                  className="min-h-[42px] flex-1 select-all rounded-control border border-line bg-surface px-3.5 py-2 font-mono text-body text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <div className="flex gap-2 sm:shrink-0">
                  <Button
                    variant="secondary"
                    size="md"
                    className="flex-1 sm:flex-none"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </Button>
                  <a
                    href={`${reviewUrl}?preview=true`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({ variant: 'primary', size: 'md', className: 'flex-1 sm:flex-none' })}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    Preview
                  </a>
                </div>
              </div>
            </div>
          </Card>

          {/* QR Code & Printable Counter Card */}
          <Card variant="default" padding="lg" className="space-y-6">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              <div className="shrink-0 rounded-card border border-line bg-white p-3.5">
                {qrPngUrl ? (
                  <img
                    src={qrPngUrl}
                    alt={`QR code to leave a voice review for ${business?.name || 'this business'}`}
                    className="h-40 w-40"
                  />
                ) : (
                  <div className="flex h-40 w-40 items-center justify-center text-caption text-zinc-500">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div className="flex items-center justify-center gap-2 sm:justify-start">
                  <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
                  <h2 className="text-body-lg font-semibold text-ink-primary">
                    Printable QR counter card
                  </h2>
                </div>
                <p className="text-body text-ink-secondary">
                  Place this QR code on counters, receipts, or table tents. Scanning opens your {business?.review_length_seconds || 15}-second voice review page right in the customer&apos;s phone browser.
                </p>

                <div className="no-print flex flex-wrap gap-2 pt-2">
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={!qrPngUrl}
                    onClick={handleDownloadQrPng}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PNG
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={!reviewUrl}
                    onClick={handleDownloadQrSvg}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download SVG
                  </Button>
                  <Button variant="secondary" size="md" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    Print QR card
                  </Button>
                </div>
              </div>
            </div>

            {/* Print-friendly preview strip */}
            <div className="rounded-control border border-line-subtle bg-surface p-4 text-center print:border-zinc-300 print:bg-white print:text-black">
              <p className="text-body font-semibold text-ink-primary print:text-black">
                {business?.name}
              </p>
              <p className="mt-1 text-caption text-ink-secondary print:text-zinc-700">
                Scan to share a {business?.review_length_seconds || 15}-second voice review. No app or sign-in required.
              </p>
            </div>
          </Card>

          {/* Practical Collection Tips */}
          <Card variant="subtle" padding="md" className="no-print">
            <h3 className="text-caption font-semibold uppercase tracking-wider text-ink-secondary">
              Ways to collect more feedback
            </h3>
            <ul className="mt-3 list-inside list-disc space-y-2 text-body text-ink-secondary">
              <li>Place the QR card at checkout or on receipts while the visit is still fresh.</li>
              <li>
                Keep the ask casual: <em className="text-ink-primary">&ldquo;Got 15 seconds to tell us how today went?&rdquo;</em>
              </li>
              <li>New transcripts, ratings, and keywords appear automatically on your Overview tab.</li>
            </ul>
          </Card>
        </div>
      )}

      {/* ─── TAB 4: SETTINGS ─── */}
      {activeTab === 'settings' && (
        <div className="mx-auto max-w-2xl">
          <BusinessSettingsForm
            business={business}
            createSupabaseClient={createSupabaseClient}
            isDev={isDev}
            onBusinessUpdated={(updated) => setBusiness(updated)}
          />
        </div>
      )}
    </DashboardShell>
  )
}
