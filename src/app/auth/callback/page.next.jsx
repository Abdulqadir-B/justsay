import AuthCallbackClient from './AuthCallback.client.jsx'

export const metadata = {
  title: 'Signing In | JustSay',
  robots: {
    index: false,
    follow: false,
  },
}

export default function AuthCallbackPage() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-ink-primary">
        <p role="alert" className="max-w-lg text-center text-body text-ink-secondary">
          Authentication needs Supabase configuration. Set VITE_SUPABASE_URL and
          VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in the environment.
        </p>
      </main>
    )
  }

  return <AuthCallbackClient supabaseUrl={supabaseUrl} supabaseKey={supabaseKey} />
}
