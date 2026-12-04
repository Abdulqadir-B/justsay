import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { getSupabaseConfig } from './supabase-config.js'

export function createSupabaseServerClient(cookies) {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig()

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase is not configured for the Next.js app.')
  }

  return createServerClient(supabaseUrl, supabaseKey, { cookies })
}
