import { redirect } from 'next/navigation'
import { userClient } from '@/lib/supabase/server'
import { loadLedger } from '@/lib/user-ledger'

/** Signs out a device whose account was deleted on another one. A page cannot do that, because it cannot change cookies. */
export async function GET() {
  if (!(await loadLedger())) await (await userClient()).auth.signOut({ scope: 'local' })
  redirect('/')
}
