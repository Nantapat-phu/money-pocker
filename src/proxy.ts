import { NextResponse, type NextRequest } from 'next/server'
import { isSection } from '@/features/site/sections'
import { refreshSession } from '@/lib/supabase/refresh-session'

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isEntrance = pathname === '/'
  // no page has this address, so the answer is a real 404 before any layout starts
  if (!isEntrance && !isSection(pathname.slice(1))) return NextResponse.rewrite(new URL('/not/found', request.url))

  const { response, isSignedIn } = await refreshSession(request)
  // a server action answers 401 by itself, a redirect would hide that
  if (isSignedIn !== isEntrance || request.method !== 'GET') return response

  const to = isSignedIn ? '/overview' : `/?next=${encodeURIComponent(pathname + search)}`
  const redirect = NextResponse.redirect(new URL(to, request.url))
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

/** The demo, the pages about the site, sign-in and files work without a session, so they never wait for one. */
export const config = { matcher: ['/((?!demo|privacy|terms|auth|api|_next|.*\\..*).*)'] }
