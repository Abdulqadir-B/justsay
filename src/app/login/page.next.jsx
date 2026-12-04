import LoginClient from '../Login.client.jsx'

export const metadata = {
  title: 'Sign In or Sign Up | JustSay',
  description: 'Sign in or create a JustSay account to manage voice reviews for your business.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function LoginPage() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <p role="alert" className="max-w-lg text-center text-body text-ink-secondary">
          Sign in needs Supabase configuration. Set VITE_SUPABASE_URL and
          VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in the environment.
        </p>
      </main>
    )
  }

  return (
    <LoginClient
      supabaseUrl={supabaseUrl}
      supabaseKey={supabaseKey}
      isDev={process.env.NODE_ENV !== 'production'}
    />
  )
}
