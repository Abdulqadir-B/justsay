import { Link, useNavigate } from 'react-router-dom'
import { createClient } from '../lib/supabase.js'
import DashboardPageContent from '../components/DashboardPageContent.jsx'

export default function DashboardPage() {
  const navigate = useNavigate()

  return (
    <DashboardPageContent
      createSupabaseClient={createClient}
      navigate={navigate}
      LinkComponent={Link}
      isDev={import.meta.env.DEV}
    />
  )
}
