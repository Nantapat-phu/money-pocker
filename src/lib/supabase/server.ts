import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { supabaseKey, supabaseUrl } from '../env'
import { cookieOptions } from './cookie-options'

/** A client that acts as the signed-in user. Row level security decides what it can reach. */
export async function userClient() {
  const store = await cookies()
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          all.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Pages cannot set cookies. The proxy has already refreshed them for this request.
        }
      },
    },
  })
}
