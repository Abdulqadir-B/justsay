import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deriveAdminKpis,
  filterAndSortBusinesses,
  getDaysForRange,
} from './adminAnalytics.js'

test('getDaysForRange maps supported ranges and defaults unknown to 30', () => {
  assert.equal(getDaysForRange('7d'), 7)
  assert.equal(getDaysForRange('30d'), 30)
  assert.equal(getDaysForRange('90d'), 90)
  assert.equal(getDaysForRange('all'), null)
  assert.equal(getDaysForRange('invalid'), 30)
})

test('deriveAdminKpis computes percentages and handles empty totals safely', () => {
  const empty = deriveAdminKpis({})
  assert.equal(empty.totalBusinesses, 0)
  assert.equal(empty.positivePct, 0)
  assert.equal(empty.activePct, 0)

  const populated = deriveAdminKpis({
    total_businesses: 10,
    new_businesses: 3,
    active_businesses: 4,
    total_reviews: 25,
    period_reviews: 20,
    average_star_rating: 4.35,
    average_sentiment_score: 0.78,
    positive_count: 14,
    neutral_count: 4,
    negative_count: 2,
    demo_reviews_total: 12,
    demo_reviews_period: 5,
    rate_limit_buckets_24h: 2,
  })

  assert.equal(populated.activePct, 40)
  assert.equal(populated.positivePct, 70)
  assert.equal(populated.neutralPct, 20)
  assert.equal(populated.negativePct, 10)
  assert.equal(populated.averageStarRating, 4.35)
  assert.equal(populated.demoReviewsTotal, 12)
  assert.equal(populated.rateLimitBuckets24h, 2)
})

test('filterAndSortBusinesses filters by name/email and sorts deterministically', () => {
  const sample = [
    {
      id: '1',
      name: 'Zeta Cafe',
      owner_email: 'zeta@example.com',
      total_reviews: 5,
      average_star_rating: 4.2,
      positive_pct: 80,
      created_at: '2026-10-01T10:00:00Z',
      last_review_at: '2026-11-01T10:00:00Z',
    },
    {
      id: '2',
      name: 'Alpha Bakery',
      owner_email: 'owner@alphabakery.com',
      total_reviews: 18,
      average_star_rating: 4.8,
      positive_pct: 95,
      created_at: '2026-11-01T10:00:00Z',
      last_review_at: '2026-11-20T10:00:00Z',
    },
  ]

  const filtered = filterAndSortBusinesses(sample, { query: 'alpha' })
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].id, '2')

  const byReviewsDesc = filterAndSortBusinesses(sample, {
    sortBy: 'total_reviews',
    sortDir: 'desc',
  })
  assert.deepEqual(
    byReviewsDesc.map((b) => b.id),
    ['2', '1']
  )

  const byNameAsc = filterAndSortBusinesses(sample, {
    sortBy: 'name',
    sortDir: 'asc',
  })
  assert.deepEqual(
    byNameAsc.map((b) => b.id),
    ['2', '1']
  )
})
