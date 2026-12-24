import { NextResponse, type NextRequest } from 'next/server'
import { takeRequest } from '@/features/auth/google'
import { safeNext } from '@/features/auth/safe-next'
import { userClient } from '@/lib/supabase/server'

/** Google sends the visitor back here, with a token or, after Cancel, with an error. */
export async function POST(request: NextRequest) {
  const answer = await request.formData()
  const token = answer.get('id_token')
  const asked = await takeRequest()
  let to = `/?problem=${answer.get('error') === 'access_denied' ? 'cancelled' : 'sign-in'}`
  if (typeof token === 'string' && asked) {
    const { error } = await (await userClient()).auth.signInWithIdToken({ provider: 'google', token, nonce: asked.nonce })
    if (!error) to = safeNext(asked.next)
  }
  return NextResponse.redirect(new URL(to, request.url), 303)
}
