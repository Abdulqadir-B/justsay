import { Link, useNavigate } from 'react-router-dom'
import { createClient } from '../lib/supabase.js'
import AdminDashboardContent from '../components/AdminDashboardContent.jsx'

export default function AdminDashboardPage() {
  const navigate = useNavigate()

  return (
    <AdminDashboardContent
      createSupabaseClient={createClient}
      navigate={navigate}
      LinkComponent={Link}
    />
  )
}
