'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { userClient } from '@/lib/supabase/server'
import { currentUser } from '@/lib/user-ledger'
import { safeNext } from './safe-next'

export async function signIn(form: FormData) {
  const origin = (await headers()).get('origin')
  const next = safeNext(String(form.get('next') ?? ''))
  // the demo offers this to people who are signed in too
  if (await currentUser()) redirect(next)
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
