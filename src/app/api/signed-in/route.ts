import { currentUser } from '@/lib/user-ledger'

/** Says only whether this visitor is signed in. Not a server action, because those wait for each other and this would hold up a save. */
export async function GET() {
  return new Response(null, { status: (await currentUser()) ? 204 : 401, headers: { 'Cache-Control': 'no-store' } })
}
