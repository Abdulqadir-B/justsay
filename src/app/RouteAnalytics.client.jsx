'use client'

import { Suspense } from 'react'
import { usePathname } from 'next/navigation'
import { Analytics as VercelAnalytics } from '@vercel/analytics/next'

function filterReviewPageEvents(event) {
  const pathname = new URL(event.url, 'https://justsay.invalid').pathname
  return pathname.startsWith('/review/') ? null : event
}

export default function RouteAnalytics() {
  return (
    <Suspense fallback={null}>
      <RouteAnalyticsForPath />
    </Suspense>
  )
}

function RouteAnalyticsForPath() {
  const pathname = usePathname() || ''
  const isReviewPage = pathname.startsWith('/review/')

  return (
    <>
      {!isReviewPage && <VercelAnalytics beforeSend={filterReviewPageEvents} />}
    </>
  )
}
