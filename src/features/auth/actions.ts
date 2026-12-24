'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { userClient } from '@/lib/supabase/server'
import { safeNext } from './safe-next'

export async function signIn(form: FormData) {
  const origin = (await headers()).get('origin')
  const next = safeNext(String(form.get('next') ?? ''))
  const supabase = await userClient()
  const { data } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: 'select_account' } },
  })
  redirect(data?.url ?? '/?problem=sign-in')
}

export async function signOut() {
  const supabase = await userClient()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
