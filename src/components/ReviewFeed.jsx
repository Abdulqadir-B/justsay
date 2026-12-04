import { useState, useEffect, useCallback, useRef } from 'react'
import ReviewCard from './ReviewCard.jsx'
import { EmptyState, Toast } from './ui/index.js'
import { MessageSquare } from 'lucide-react'

/**
 * Live customer review feed subscribed to Supabase Realtime inserts.
 */
export default function ReviewFeed({
  businessId,
  createSupabaseClient,
  initialReviews,
  onNewReview,
  onKeywordClick,
  emptyAction = null,
}) {
  const [reviews, setReviews] = useState(initialReviews)
  const [newReviewIds, setNewReviewIds] = useState(new Set())
  const [toastMessage, setToastMessage] = useState(null)
  const toastTimerRef = useRef(null)
  // Track whether any real-time insert has been received so we can merge
  // instead of replace when the parent's initialReviews reference changes.
  const hasLiveInsert = useRef(false)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3500)
  }, [])

  // Sync with parent data only when no real-time reviews have been received yet.
  // Once a live insert arrives we merge in the realtime handler instead, so we
  // never drop an optimistically-added review by overwriting state.
  useEffect(() => {
    if (!hasLiveInsert.current) {
      setReviews(initialReviews)
    }
  }, [initialReviews])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const supabase = createSupabaseClient()

    const channel = supabase
      .channel(`reviews-${businessId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'reviews',
          filter: `business_id=eq.${businessId}`,
        },
        (payload) => {
          const newReview = payload.new
          hasLiveInsert.current = true
          setReviews((prev) => [newReview, ...prev.filter((r) => r.id !== newReview.id)])
          setNewReviewIds((prev) => new Set(prev).add(newReview.id))
          showToast('New voice review received')
          onNewReview?.(newReview)

          setTimeout(() => {
            setNewReviewIds((prev) => {
              const next = new Set(prev)
              next.delete(newReview.id)
              return next
            })
          }, 4000)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [businessId, createSupabaseClient, showToast, onNewReview])

  return (
    <div className="relative">
      <Toast
        message={toastMessage}
        visible={Boolean(toastMessage)}
        onDismiss={() => setToastMessage(null)}
      />

      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No reviews yet"
          description="Share your review link or QR code. Customer feedback will appear here in real time."
          action={emptyAction}
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              isNew={newReviewIds.has(review.id)}
              onKeywordClick={onKeywordClick}
            />
          ))}
        </div>
      )}
    </div>
  )
}
