import { createBrowserClient } from '@supabase/ssr'

let supabaseInstance = null
let configuredUrl = null
let configuredKey = null

export function getNextSupabaseClient(url, key) {
  if (!url || !key) {
    throw new Error('Supabase is not configured for the Next.js app.')
  }

  if (!supabaseInstance) {
    configuredUrl = url
    configuredKey = key
    supabaseInstance = createBrowserClient(url, key)
  } else if (configuredUrl !== url || configuredKey !== key) {
    throw new Error('Supabase configuration changed after the client was initialized.')
  }

  return supabaseInstance
}
