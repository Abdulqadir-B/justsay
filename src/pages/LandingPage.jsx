import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import LandingPageContent from '../components/LandingPageContent.jsx'
import { createClient } from '../lib/supabase.js'

export default function LandingPage() {
  const [isSignedIn, setIsSignedIn] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setIsSignedIn(Boolean(data.user))
    })
  }, [])

  return <LandingPageContent LinkComponent={Link} isSignedIn={isSignedIn} />
}
