'use client'

import { useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DashboardPageContent from '../../components/DashboardPageContent.jsx'
import { getNextSupabaseClient } from '../../lib/supabase-next.js'

function NextLinkAdapter({ to, ...props }) {
  return <Link href={to} prefetch={false} {...props} />
}

export default function DashboardClient({
  supabaseUrl,
  supabaseKey,
  userEmail,
  isDev,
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
    <DashboardPageContent
      createSupabaseClient={createSupabaseClient}
      navigate={navigate}
      LinkComponent={NextLinkAdapter}
      initialUserEmail={userEmail}
      isDev={isDev}
      showAdminLink={false}
    />
  )
}
