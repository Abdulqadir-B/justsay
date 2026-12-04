import { Star } from 'lucide-react'
import SentimentBadge from './SentimentBadge.jsx'
import { Card } from './ui/index.js'

function getRelativeTime(dateString) {
  const now = Date.now()
  const date = new Date(dateString).getTime()
  const diffMs = now - date
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return new Date(dateString).toLocaleDateString()
}

/**
 * Individual voice review transcript card with sentiment, rating, and clickable keywords.
 */
export default function ReviewCard({ review, isNew = false, onKeywordClick }) {
  const scorePercent = Math.round((review.sentiment_score ?? 0) * 100)
  const rating = review.star_rating ?? 0

  return (
    <Card
      as="article"
      variant="default"
      padding="md"
      interactive
      className={isNew ? 'animate-slide-in border-accent/50' : ''}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <SentimentBadge sentiment={review.sentiment} />
          <span className="font-mono text-caption tabular-nums text-ink-secondary">
            {scorePercent}/100
          </span>
          <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  star <= rating ? 'fill-amber-400 text-amber-400' : 'fill-none text-line-strong'
                }`}
              />
            ))}
          </div>
        </div>
        <time dateTime={review.created_at} className="text-caption text-ink-muted">
          {getRelativeTime(review.created_at)}
        </time>
      </div>

      <p className="mt-3 break-words text-body leading-relaxed text-ink-primary">
        &ldquo;{review.transcript}&rdquo;
      </p>

      {review.keywords && review.keywords.length > 0 && (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-1.5 border-t border-line-subtle pt-3">
          <span className="mr-1 text-caption text-ink-muted">Topics:</span>
          {review.keywords.map((keyword, index) => (
            <span key={`${keyword}-${index}`} className="inline-flex items-baseline">
              {index > 0 && (
                <span className="mr-1 text-line-strong" aria-hidden="true">·</span>
              )}
              <button
                type="button"
                onClick={() => onKeywordClick?.(keyword)}
                aria-label={`Filter reviews by keyword ${keyword}`}
                className="min-h-[30px] cursor-pointer text-caption text-ink-secondary underline-offset-2 transition-colors duration-fast hover:text-ink-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {keyword}
              </button>
            </span>
          ))}
        </div>
      )}
    </Card>
  )
}
