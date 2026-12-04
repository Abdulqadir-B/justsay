import { notFound } from 'next/navigation'
import ReviewClient from '../../Review.client.jsx'

export const metadata = {
  title: 'Leave a Voice Review | JustSay',
  description: 'Share quick voice feedback with this business through JustSay.',
  robots: {
    index: false,
    follow: false,
  },
}

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export default async function BusinessReviewPage({ params, searchParams }) {
  const [{ businessId }, query] = await Promise.all([params, searchParams])

  if (!UUID_PATTERN.test(businessId)) {
    notFound()
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <p role="alert" className="max-w-lg text-center text-body text-ink-secondary">
          Review pages need Supabase configuration. Set VITE_SUPABASE_URL and
          VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in the environment.
        </p>
      </main>
    )
  }

  return (
    <ReviewClient
      businessId={businessId}
      isPreview={query.preview === 'true'}
      supabaseUrl={supabaseUrl}
      supabaseKey={supabaseKey}
      isDev={process.env.NODE_ENV !== 'production'}
    />
  )
}
