'use client'

import { useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getNextSupabaseClient } from '../../../lib/supabase-next.js'

export default function AuthCallbackClient({ supabaseUrl, supabaseKey }) {
  const router = useRouter()
  const supabase = useMemo(
    () => getNextSupabaseClient(supabaseUrl, supabaseKey),
    [supabaseKey, supabaseUrl]
  )

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      router.replace(data.session ? '/dashboard' : '/login')
    })

    return () => {
      active = false
    }
  }, [router, supabase])

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-body text-ink-secondary">
      <span role="status" aria-live="polite" className="flex items-center gap-2.5">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        Signing you in...
      </span>
    </main>
  )
}
