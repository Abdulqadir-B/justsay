export const DATE_RANGE_OPTIONS = [
  { value: '7d', label: '7d', days: 7 },
  { value: '30d', label: '30d', days: 30 },
  { value: '90d', label: '90d', days: 90 },
  { value: 'all', label: 'All', days: null },
]

export function getDaysForRange(range) {
  const match = DATE_RANGE_OPTIONS.find((opt) => opt.value === range)
  return match ? match.days : 30
}

/**
 * Computes derived percentages and formatted KPI values from the RPC payload.
 */
export function deriveAdminKpis(totals = {}) {
  const totalBusinesses = Number(totals.total_businesses ?? 0)
  const newBusinesses = Number(totals.new_businesses ?? 0)
  const activeBusinesses = Number(totals.active_businesses ?? 0)
  const totalReviews = Number(totals.total_reviews ?? 0)
  const periodReviews = Number(totals.period_reviews ?? 0)
  const positiveCount = Number(totals.positive_count ?? 0)
  const neutralCount = Number(totals.neutral_count ?? 0)
  const negativeCount = Number(totals.negative_count ?? 0)
  const sentimentTotal = positiveCount + neutralCount + negativeCount

  const positivePct =
    sentimentTotal > 0 ? Math.round((positiveCount / sentimentTotal) * 100) : 0
  const neutralPct =
    sentimentTotal > 0 ? Math.round((neutralCount / sentimentTotal) * 100) : 0
  const negativePct =
    sentimentTotal > 0 ? Math.max(0, 100 - positivePct - neutralPct) : 0

  const activePct =
    totalBusinesses > 0 ? Math.round((activeBusinesses / totalBusinesses) * 100) : 0

  return {
    totalBusinesses,
    newBusinesses,
    activeBusinesses,
    activePct,
    totalReviews,
    periodReviews,
    averageStarRating: Number(totals.average_star_rating ?? 0),
    averageSentimentScore: Number(totals.average_sentiment_score ?? 0),
    positiveCount,
    neutralCount,
    negativeCount,
    positivePct,
    neutralPct,
    negativePct,
    demoReviewsTotal: Number(totals.demo_reviews_total ?? 0),
    demoReviewsPeriod: Number(totals.demo_reviews_period ?? 0),
    rateLimitBuckets24h: Number(totals.rate_limit_buckets_24h ?? 0),
  }
}

/**
 * Filters and sorts read-only business summary rows for the admin table.
 */
export function filterAndSortBusinesses(
  businesses = [],
  { query = '', sortBy = 'created_at', sortDir = 'desc' } = {}
) {
  const q = String(query || '').trim().toLowerCase()

  const filtered = q
    ? businesses.filter(
        (b) =>
          String(b.name || '').toLowerCase().includes(q) ||
          String(b.owner_email || '').toLowerCase().includes(q)
      )
    : [...businesses]

  const dir = sortDir === 'asc' ? 1 : -1

  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return dir * String(a.name || '').localeCompare(String(b.name || ''))
      case 'total_reviews':
        return dir * ((Number(a.total_reviews) || 0) - (Number(b.total_reviews) || 0))
      case 'average_star_rating':
        return (
          dir *
          ((Number(a.average_star_rating) || 0) - (Number(b.average_star_rating) || 0))
        )
      case 'positive_pct':
        return dir * ((Number(a.positive_pct) || 0) - (Number(b.positive_pct) || 0))
      case 'last_review_at': {
        const aTime = a.last_review_at ? new Date(a.last_review_at).getTime() : 0
        const bTime = b.last_review_at ? new Date(b.last_review_at).getTime() : 0
        return dir * (aTime - bTime)
      }
      case 'created_at':
      default: {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
        return dir * (aTime - bTime)
      }
    }
  })

  return filtered
}
