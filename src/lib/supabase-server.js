import 'server-only'
import { createServerClient } from '@supabase/ssr'

export function createSupabaseServerClient(cookies) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase is not configured for the Next.js app.')
  }

  return createServerClient(supabaseUrl, supabaseKey, { cookies })
}
