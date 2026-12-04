import { cookies } from 'next/headers'
import Link from 'next/link'
import ReviewClient from '../Review.client.jsx'
import { buttonStyles } from '../../components/ui/index.js'
import { createSupabaseServerClient } from '../../lib/supabase-server.js'
import { getSupabaseConfig } from '../../lib/supabase-config.js'

export const metadata = {
  title: 'Try a Voice Review | JustSay',
  description: "Try JustSay's voice review experience without creating an account.",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function DemoPage() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig()

  if (supabaseUrl && supabaseKey) {
    const cookieStore = await cookies()
    const supabase = createSupabaseServerClient({
      getAll() {
        return cookieStore.getAll()
      },
    })
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error && error.name !== 'AuthSessionMissingError') {
      throw error
    }

    if (user) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10 text-ink-primary">
          <div className="w-full max-w-lg border-t border-line-subtle pt-6">
            <p className="text-caption font-medium uppercase tracking-widest text-accent">
              You&apos;re signed in
            </p>
            <h1 className="mt-3 text-heading-md font-semibold tracking-tight">
              Use your own review link
            </h1>
            <p className="mt-3 text-body text-ink-secondary">
              The demo is for visitors. To test the customer experience, open your dashboard,
              go to Share, and use your business review link.
            </p>
            <Link
              href="/dashboard"
              className={`${buttonStyles({ variant: 'primary', size: 'lg' })} mt-6`}
            >
              Open dashboard
            </Link>
          </div>
        </main>
      )
    }
  }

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
