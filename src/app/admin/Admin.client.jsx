'use client'

import { useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AdminDashboardContent from '../../components/AdminDashboardContent.jsx'
import { getNextSupabaseClient } from '../../lib/supabase-next.js'

function NextLinkAdapter({ to, ...props }) {
  return <Link href={to} prefetch={false} {...props} />
}

export default function AdminClient({
  supabaseUrl,
  supabaseKey,
  userEmail,
  isPlatformAdmin,
}) {
  const router = useRouter()
  const supabase = useMemo(
    () => getNextSupabaseClient(supabaseUrl, supabaseKey),
    [supabaseKey, supabaseUrl]
  )
  const navigate = useCallback(
    (path, options = {}) => {
      if (options.replace) {
        router.replace(path)
      } else {
        router.push(path)
      }
    },
    [router]
  )
  const createSupabaseClient = useCallback(() => supabase, [supabase])

  return (
    <AdminDashboardContent
      createSupabaseClient={createSupabaseClient}
      navigate={navigate}
      LinkComponent={NextLinkAdapter}
      initialAdminStatus={isPlatformAdmin}
      initialUserEmail={userEmail}
    />
  )
}
