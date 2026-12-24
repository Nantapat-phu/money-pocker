import { NextResponse, type NextRequest } from 'next/server'
import { safeNext } from '@/features/auth/safe-next'
import { userClient } from '@/lib/supabase/server'

/** Google sends the visitor back here, with a code or, after Cancel, with an error. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  if (code) {
    const supabase = await userClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNext(searchParams.get('next')), request.url))
  }
  const problem = searchParams.get('error') === 'access_denied' ? 'cancelled' : 'sign-in'
  return NextResponse.redirect(new URL(`/?problem=${problem}`, request.url))
}
