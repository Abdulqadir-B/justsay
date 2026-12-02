import { Badge } from './ui/Badge.jsx'

const sentimentVariant = {
  positive: { label: 'Positive', variant: 'positive' },
  neutral: { label: 'Neutral', variant: 'neutral' },
  negative: { label: 'Negative', variant: 'negative' },
}

/**
 * Sentiment status badge using dedicated sentiment color tokens.
 */
export default function SentimentBadge({ sentiment, className = '' }) {
  const config = sentimentVariant[sentiment] ?? sentimentVariant.neutral

  return (
    <Badge variant={config.variant} dot className={className}>
      {config.label}
    </Badge>
  )
}
