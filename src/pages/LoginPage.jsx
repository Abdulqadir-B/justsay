import { useNavigate, Link } from 'react-router-dom'
import LoginPageContent from '../components/LoginPageContent.jsx'
import { createClient } from '../lib/supabase.js'

export default function LoginPage() {
  const navigate = useNavigate()

  return (
    <LoginPageContent
      LinkComponent={Link}
      navigate={navigate}
      createSupabaseClient={createClient}
      isDev={import.meta.env.DEV}
    />
  )
}
