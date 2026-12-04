import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '../../lib/supabase-server.js'
import DashboardClient from './Dashboard.client.jsx'

export const metadata = {
  title: 'Business Dashboard | JustSay',
  description: 'Manage voice reviews, customer sentiment, ratings, and review links in JustSay.',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function DashboardPage() {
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
  if (!user) {
    redirect('/login')
  }

  return (
    <DashboardClient
      supabaseUrl={process.env.VITE_SUPABASE_URL}
      supabaseKey={
        process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
      }
      userEmail={user.email ?? ''}
      isDev={process.env.NODE_ENV !== 'production'}
    />
  )
}
