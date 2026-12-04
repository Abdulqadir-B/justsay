import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '../../../lib/supabase-server.js'

export async function GET(request) {
  const callbackUrl = new URL(request.url)
  const code = callbackUrl.searchParams.get('code')
  if (!code) {
    return NextResponse.redirect(new URL('/login?authError=callback', callbackUrl))
  }

  const cookieStore = await cookies()
  const supabase = createSupabaseServerClient({
    getAll() {
      return cookieStore.getAll()
    },
    setAll(cookiesToSet) {
      cookiesToSet.forEach(({ name, value, options }) => {
        cookieStore.set(name, value, options)
      })
    },
  })

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    console.error('Supabase OAuth callback failed:', error)
    return NextResponse.redirect(new URL('/login?authError=callback', callbackUrl))
  }

  return NextResponse.redirect(new URL('/dashboard', callbackUrl))
}
