'use client'

import { useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import ReviewPageContent from '../components/ReviewPageContent.jsx'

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
  const createSupabaseClient = useMemo(() => {
    let supabase

    return () => {
      if (!supabase) {
        supabase = createClient(supabaseUrl, supabaseKey)
      }
      return supabase
    }
  }, [supabaseKey, supabaseUrl])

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
