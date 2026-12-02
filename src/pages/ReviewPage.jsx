import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Eye, Lock, Mic, Star } from 'lucide-react'
import VoiceRecorder from '../components/VoiceRecorder.jsx'
import SentimentBadge from '../components/SentimentBadge.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { Badge, Button, Card, ReviewPageSkeleton, buttonStyles } from '../components/ui/index.js'
import { createClient } from '../lib/supabase.js'

const DEMO_BUSINESS_ID = '00000000-0000-4000-8000-000000000001'

export default function ReviewPage({ isDemo = false }) {
  const { businessId } = useParams()
  const [searchParams] = useSearchParams()
  const isPreview = searchParams.get('preview') === 'true'
  const resolvedBusinessId = isDemo ? DEMO_BUSINESS_ID : businessId

  const [businessName, setBusinessName] = useState(null)
  const [businessLogoUrl, setBusinessLogoUrl] = useState(null)
  const [customPrompt, setCustomPrompt] = useState(null)
  const [reviewLengthSeconds, setReviewLengthSeconds] = useState(15)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    async function fetchBusiness() {
      try {
        const supabase = createClient()
        let { data, error } = await supabase
          .from('public_businesses')
          .select('name, logo_url, custom_prompt, review_length_seconds')
          .eq('id', resolvedBusinessId)
          .maybeSingle()

        // Graceful fallback if migration 009 is not yet applied
        if (error) {
          const fallback = await supabase
            .from('public_businesses')
            .select('name')
            .eq('id', resolvedBusinessId)
            .maybeSingle()
          data = fallback.data
          error = fallback.error
        }

        if (error || !data) {
          setNotFound(true)
        } else {
          setBusinessName(data.name)
          setBusinessLogoUrl(data.logo_url || null)
          setCustomPrompt(data.custom_prompt || null)
          setReviewLengthSeconds(Number(data.review_length_seconds) || 15)
        }
      } catch {
        setNotFound(true)
      } finally {
        setLoading(false)
      }
    }
    fetchBusiness()
  }, [resolvedBusinessId])

  const handleSubmit = useCallback(
    async (audioBlob, mimeType) => {
      setIsSubmitting(true)
      setSubmitError(null)

      const tStart = performance.now()
      try {
        const tEncodeStart = performance.now()
        const audioBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onloadend = () => {
            const res = reader.result
            const base64 = typeof res === 'string' ? res.split(',')[1] : ''
            resolve(base64)
          }
          reader.onerror = () => reject(new Error('Failed to encode audio'))
          reader.readAsDataURL(audioBlob)
        })
        const encodeTimeMs = (performance.now() - tEncodeStart).toFixed(0)

        const tCallStart = performance.now()
        const supabase = createClient()
        const { data, error } = await supabase.functions.invoke('process-review', {
          body: {
            audioBase64,
            mimeType,
            businessId: resolvedBusinessId,
            demo: isDemo,
          },
        })
        const callTimeSec = ((performance.now() - tCallStart) / 1000).toFixed(2)
        const totalTimeSec = ((performance.now() - tStart) / 1000).toFixed(2)

        if (import.meta.env.DEV) {
          console.log(
            `[VoiceReview Latency Profile] Total: ${totalTimeSec}s (Client Encode: ${encodeTimeMs}ms, Network+Server: ${callTimeSec}s)`
          )
          if (data?.timings) {
            console.log('[VoiceReview Server Timings]', data.timings)
          }
        }

        if (error || !data?.success) {
          let technicalMsg = data?.error || error?.message
          if (error && error.context) {
            try {
              const errBody = await error.context.json()
              if (errBody?.error) technicalMsg = errBody.error
              if (errBody?.attempts && import.meta.env.DEV) {
                console.warn('[VoiceReview] Server model attempts diagnostics:', errBody.attempts)
              }
            } catch {
              // ignore parse errors
            }
          }
          if (import.meta.env.DEV) {
            console.error('[VoiceReview] Edge function error detail:', technicalMsg, error)
          }
          throw new Error(technicalMsg || 'Failed to submit review')
        }

        if (isDemo) {
          setAnalysisResult(data.analysis)
        }
        setSubmitted(true)
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('[VoiceReview] Submission error:', err)
        }
        let userFriendlyMessage = "We couldn't process your voice note right now. Please try again."
        const msg = (err?.message || '').toLowerCase()

        if (msg.includes('business not found')) {
          userFriendlyMessage = 'This review link is invalid or no longer active.'
        } else if (msg.includes('too many review submissions')) {
          userFriendlyMessage = 'Too many submissions from this connection. Please try again later.'
        } else if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('load failed')) {
          userFriendlyMessage = 'Connection issue. Please check your internet and try again.'
        }

        setSubmitError(userFriendlyMessage)
      } finally {
        setIsSubmitting(false)
      }
    },
    [isDemo, resolvedBusinessId]
  )

  if (loading) {
    return <ReviewPageSkeleton />
  }

  if (notFound) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 pb-safe">
        <Card variant="default" padding="lg" className="w-full max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-card border border-line bg-surface-elevated text-ink-muted">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-heading-sm font-semibold text-ink-primary">Review link not found</h1>
          <p className="mt-2 text-body text-ink-secondary">
            This link doesn&apos;t match an active business. Check the URL or ask the business for a fresh link.
          </p>
          <div className="mt-6">
            <Link to="/" className={buttonStyles({ variant: 'secondary', size: 'lg', fullWidth: true })}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to JustSay
            </Link>
          </div>
        </Card>
      </main>
    )
  }

  if (submitted) {
    if (isDemo && analysisResult) {
      const scorePercent = Math.round((analysisResult.sentiment_score ?? 0) * 100)

      return (
        <div className="min-h-screen bg-surface px-4 py-10 text-ink-primary pb-safe sm:py-16">
          <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-5 text-caption font-medium uppercase tracking-widest text-accent">
                Demo result
              </p>
              <h1 className="mt-2 text-heading-md font-semibold text-ink-primary">
                Here&apos;s what JustSay captured
              </h1>
              <p className="mt-2 text-body text-ink-secondary">
                Your 15-second voice review was transcribed and structured automatically.
              </p>
            </div>

            <Card variant="default" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SentimentBadge sentiment={analysisResult.sentiment} />
                <div className="flex items-center gap-1" aria-label={`${analysisResult.star_rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      aria-hidden="true"
                      className={`h-4 w-4 ${
                        star <= analysisResult.star_rating ? 'fill-amber-400 text-amber-400' : 'text-line-strong'
                      }`}
                    />
                  ))}
                  <span className="ml-1.5 font-mono text-caption text-ink-secondary">
                    {analysisResult.star_rating}/5
                  </span>
                </div>
              </div>

              <blockquote className="mt-5 border-l-2 border-accent/60 pl-4 text-body-lg leading-relaxed text-ink-primary">
                &ldquo;{analysisResult.transcript}&rdquo;
              </blockquote>

              <div className="mt-6 grid gap-4 border-t border-line-subtle pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-caption text-ink-muted">Sentiment score</p>
                  <p className="mt-1 font-mono text-heading-sm font-semibold tabular-nums text-ink-primary">
                    {scorePercent} / 100
                  </p>
                </div>
                <div>
                  <p className="text-caption text-ink-muted">Keywords</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {analysisResult.keywords?.length > 0 ? (
                      analysisResult.keywords.map((keyword) => (
                        <span
                          key={keyword}
                          className="rounded-md border border-line bg-surface-elevated px-2.5 py-0.5 text-caption text-ink-secondary"
                        >
                          #{keyword}
                        </span>
                      ))
                    ) : (
                      <span className="text-body text-ink-secondary">None detected</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login"
                className={buttonStyles({ variant: 'primary', size: 'lg', className: 'flex-1' })}
              >
                Create your review link
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  setAnalysisResult(null)
                  setSubmitted(false)
                }}
              >
                Record another
              </Button>
            </div>

            <div className="text-center">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-body text-ink-secondary transition-colors hover:text-ink-primary"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to JustSay
              </Link>
            </div>
          </main>
        </div>
      )
    }

    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 pb-safe">
        <Card variant="default" padding="lg" className="w-full max-w-sm text-center animate-fade-in">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-heading-sm font-semibold text-ink-primary">Thank you!</h1>
          <p className="mt-2 text-body text-ink-secondary">
            {isDemo ? (
              'You just experienced how a customer leaves feedback with JustSay.'
            ) : (
              <>
                Your feedback was shared with{' '}
                <span className="font-medium text-ink-primary">{businessName}</span>.
              </>
            )}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {isDemo && (
              <Link to="/login" className={buttonStyles({ variant: 'primary', size: 'lg', fullWidth: true })}>
                Create your review link
              </Link>
            )}
            {isPreview && (
              <Link to="/dashboard" className={buttonStyles({ variant: 'primary', size: 'lg', fullWidth: true })}>
                Return to dashboard
              </Link>
            )}
            <Button variant="secondary" size="lg" fullWidth onClick={() => setSubmitted(false)}>
              Record another
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink-primary">
      {isPreview && (
        <aside className="sticky top-0 z-40 border-b border-line-subtle bg-surface-subtle/90 px-4 py-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-body text-ink-secondary">
              <Eye className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span className="font-medium text-ink-primary">Preview mode</span>
              <span className="hidden sm:inline">· Test how customers leave a review</span>
            </div>
            <Link to="/dashboard" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Dashboard
            </Link>
          </div>
        </aside>
      )}

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12">
        <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
          {/* Header with neutral label & prominent business name */}
          <header className="space-y-3">
            {!isDemo && businessLogoUrl && (
              <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-card border border-line bg-surface-card">
                <img
                  src={businessLogoUrl}
                  alt={`${businessName} logo`}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <Badge variant="default">
              <Mic className="h-3 w-3 text-accent" aria-hidden="true" />
              {isDemo ? 'Interactive demo' : `${reviewLengthSeconds}-second voice review`}
            </Badge>
            <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary sm:text-heading-lg">
              {isDemo ? 'Try a voice review' : businessName}
            </h1>
            <p className="text-body text-ink-secondary">
              {isDemo
                ? 'Record up to 15 seconds to see the transcript, sentiment, and keywords.'
                : customPrompt || `Share quick voice feedback for ${businessName} in up to ${reviewLengthSeconds} seconds.`}
            </p>
          </header>

          {/* Hero Recorder Card */}
          <Card variant="default" padding="lg" className="w-full">
            <VoiceRecorder
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              maxSeconds={isDemo ? 15 : reviewLengthSeconds}
            />

            {!isSubmitting && (
              <div className="mt-6 flex items-center justify-center gap-2 border-t border-line-subtle pt-4 text-caption text-ink-muted">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Transcribed automatically; audio recording is not kept.</span>
              </div>
            )}
          </Card>

          {/* Submission Error */}
          {submitError && (
            <div
              role="alert"
              className="w-full rounded-card border border-sentiment-negative/30 bg-sentiment-negative/10 p-4 text-center animate-fade-in"
            >
              <p className="text-body text-rose-200">{submitError}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => setSubmitError(null)}
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Subtle Footer */}
          <footer className="flex w-full items-center justify-center pb-safe pt-2">
            <Link
              to="/"
              aria-label="JustSay home"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-control px-3 text-caption text-ink-muted transition-colors hover:text-ink-primary"
            >
              <span>Powered by</span>
              <BrandLogo size="sm" />
            </Link>
          </footer>
        </div>
      </main>
    </div>
  )
}
