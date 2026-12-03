'use client'

import Link from 'next/link'
import LandingPageContent from '../components/LandingPageContent.jsx'

function NextLinkAdapter({ to, ...props }) {
  return <Link href={to} {...props} />
}

export default function NextLandingPage() {
  return <LandingPageContent LinkComponent={NextLinkAdapter} isSignedIn={false} />
}
