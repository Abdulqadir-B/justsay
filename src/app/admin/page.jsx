import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '../../lib/supabase-server.js'
import { getSupabaseConfig } from '../../lib/supabase-config.js'
import AdminClient from './Admin.client.jsx'

export const metadata = {
  title: 'Admin Analytics | JustSay',
  description: 'Platform-wide analytics and vitals for JustSay administrators.',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminPage() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig()
  const cookieStore = await cookies()
  const supabase = createSupabaseServerClient({
    getAll() {
      return cookieStore.getAll()
    },
  })
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError && userError.name !== 'AuthSessionMissingError') {
    throw userError
  }
  if (!user) {
    redirect('/login')
  }

  const { data: isPlatformAdmin, error: adminError } = await supabase.rpc(
    'is_platform_admin'
  )
  if (adminError) {
    throw adminError
  }

  return (
    <AdminClient
      supabaseUrl={supabaseUrl}
      supabaseKey={supabaseKey}
      userEmail={user.email ?? ''}
      isPlatformAdmin={isPlatformAdmin === true}
    />
  )
}
