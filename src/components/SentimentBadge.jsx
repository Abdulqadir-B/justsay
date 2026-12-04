import { Frown, Meh, Smile } from 'lucide-react'

const sentimentPresentation = {
  positive: { label: 'Positive', icon: Smile, className: 'text-sentiment-positive' },
  neutral: { label: 'Neutral', icon: Meh, className: 'text-ink-muted' },
  negative: { label: 'Negative', icon: Frown, className: 'text-sentiment-negative' },
}

export default function SentimentBadge({ sentiment, className = '' }) {
  const config = sentimentPresentation[sentiment] ?? sentimentPresentation.neutral
  const Icon = config.icon

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-caption font-medium',
        config.className,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {config.label}
    </span>
  )
}
