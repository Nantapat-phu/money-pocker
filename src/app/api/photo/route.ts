import type { NextRequest } from 'next/server'
import { photoAt } from '@/lib/photos'

/** Shows the photo of the signed-in user. The storage refuses the files of anybody else. */
export async function GET(request: NextRequest) {
  const photo = await photoAt(request.nextUrl.searchParams.get('at') ?? '')
  if (!photo) return new Response(null, { status: 404 })
  // every photo has an address of its own, so it never changes
  return new Response(photo, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' } })
}
