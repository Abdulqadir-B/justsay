import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from './lib/supabase-server.js'

export async function proxy(request) {
  let response = NextResponse.next({ request })
  const supabase = createSupabaseServerClient({
    getAll() {
      return request.cookies.getAll()
    },
    setAll(cookiesToSet, headers) {
      cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
      response = NextResponse.next({ request })
      cookiesToSet.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options)
      })
      Object.entries(headers).forEach(([name, value]) => {
        response.headers.set(name, value)
      })
    },
  })

  const { error } = await supabase.auth.getClaims()
  if (error && error.name !== 'AuthSessionMissingError') {
    throw error
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
