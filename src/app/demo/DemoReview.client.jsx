'use client'

import { useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import ReviewPageContent from '../../components/ReviewPageContent.jsx'

function NextLinkAdapter({ to, ...props }) {
  return <Link href={to} prefetch={false} {...props} />
}

export default function DemoReview({ supabaseUrl, supabaseKey, isDev }) {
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
      isDemo
      LinkComponent={NextLinkAdapter}
      createSupabaseClient={createSupabaseClient}
      isDev={isDev}
    />
  )
}
