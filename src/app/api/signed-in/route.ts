import type { NextRequest } from 'next/server'
import { currentUser } from '@/lib/user-ledger'

/** Says only whether the visitor that a page was opened for is still signed in. Not a server action, because those wait for each other and this would hold up a save. */
export async function GET(request: NextRequest) {
  const isSame = (await currentUser())?.id === request.nextUrl.searchParams.get('user')
  return new Response(null, { status: isSame ? 204 : 401, headers: { 'Cache-Control': 'no-store' } })
}
