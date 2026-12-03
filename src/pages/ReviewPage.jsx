import { useParams, useSearchParams, Link } from 'react-router-dom'
import ReviewPageContent from '../components/ReviewPageContent.jsx'
import { createClient } from '../lib/supabase.js'

export default function ReviewPage({ isDemo = false }) {
  const { businessId } = useParams()
  const [searchParams] = useSearchParams()

  return (
    <ReviewPageContent
      businessId={businessId}
      isDemo={isDemo}
      isPreview={searchParams.get('preview') === 'true'}
      LinkComponent={Link}
      createSupabaseClient={createClient}
      isDev={import.meta.env.DEV}
    />
  )
}
