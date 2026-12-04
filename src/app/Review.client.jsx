'use client'

import { useCallback, useMemo } from 'react'
import Link from 'next/link'
import ReviewPageContent from '../components/ReviewPageContent.jsx'
import { getNextSupabaseClient } from '../lib/supabase-next.js'

function NextLinkAdapter({ to, ...props }) {
  return <Link href={to} prefetch={false} {...props} />
}

export default function ReviewClient({
  supabaseUrl,
  supabaseKey,
  isDev,
  businessId,
  isDemo = false,
  isPreview = false,
}) {
  const supabase = useMemo(
    () => getNextSupabaseClient(supabaseUrl, supabaseKey),
    [supabaseKey, supabaseUrl]
  )
  const createSupabaseClient = useCallback(() => supabase, [supabase])

  return (
    <ReviewPageContent
      businessId={businessId}
      isDemo={isDemo}
      isPreview={isPreview}
      LinkComponent={NextLinkAdapter}
      createSupabaseClient={createSupabaseClient}
      isDev={isDev}
    />
  )
}
