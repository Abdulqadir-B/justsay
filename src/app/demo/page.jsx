import ReviewClient from '../Review.client.jsx'
import { getSupabaseConfig } from '../../lib/supabase-config.js'

export const metadata = {
  title: 'Try a Voice Review | JustSay',
  description: "Try JustSay's voice review experience without creating an account.",
  robots: {
    index: false,
    follow: false,
  },
}

export default function DemoPage() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig()

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <p role="alert" className="max-w-lg text-center text-body text-ink-secondary">
          The demo needs Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) in the environment.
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
