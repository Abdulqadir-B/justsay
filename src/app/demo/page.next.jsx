import ReviewClient from '../Review.client.jsx'

export const metadata = {
  title: 'Try a Voice Review | JustSay',
  description: "Try JustSay's voice review experience without creating an account.",
  robots: {
    index: false,
    follow: false,
  },
}

export default function DemoPage() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <p role="alert" className="max-w-lg text-center text-body text-ink-secondary">
          The demo needs Supabase configuration. Set VITE_SUPABASE_URL and
          VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in the environment.
        </p>
      </main>
    )
  }

  return (
    <ReviewClient
      supabaseUrl={supabaseUrl}
      supabaseKey={supabaseKey}
      isDev={process.env.NODE_ENV !== 'production'}
      isDemo
    />
  )
}
