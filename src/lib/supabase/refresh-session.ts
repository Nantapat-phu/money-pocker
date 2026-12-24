import { createServerClient } from '@supabase/ssr'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { supabaseKey, supabaseUrl } from '../env'
import { cookieOptions } from './cookie-options'

/** Renews the session cookies when they are old. Returns the response that carries them, and whether somebody is signed in: null when the sign-in service did not answer. */
export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all, headers) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value))
      },
    },
  })
  const { data, error } = await supabase.auth.getClaims()
  return { response, isSignedIn: isAuthRetryableFetchError(error) ? null : Boolean(data?.claims) }
}
