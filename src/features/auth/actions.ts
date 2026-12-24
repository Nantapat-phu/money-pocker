'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { userClient } from '@/lib/supabase/server'
import { currentUser } from '@/lib/user-ledger'
import { googlePage } from './google'
import { safeNext } from './safe-next'

export async function signIn(form: FormData) {
  const origin = (await headers()).get('origin')
  const next = safeNext(String(form.get('next') ?? ''))
  // the demo offers this to people who are signed in too
  redirect((await currentUser()) ? next : await googlePage(origin!, next))
}

export async function signOut() {
  const supabase = await userClient()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
