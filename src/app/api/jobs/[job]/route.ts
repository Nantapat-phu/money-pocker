import type { NextRequest } from 'next/server'
import { dailyRound, eveningRound } from '@/features/mail/rounds'
import { withGmail } from '@/lib/gmail'
import { mailStore, type Call } from '@/lib/mail-store'
import { adminClient } from '@/lib/supabase/admin'
import { serverNow } from '@/lib/today'

const JOBS = new Map([
  ['evening', eveningRound],
  ['daily', dailyRound],
])
/** Mail goes out one by one, so many users take a while. */
export const maxDuration = 300
/** After this no new mail is started, so that the last one is not cut off. */
const TIME_TO_SEND = 200_000

const call: Call = async (name, input) => {
  const { data, error } = await adminClient().rpc(name, input)
  // the code of the database goes in the log, its message can hold more than that
  if (error) throw Object.assign(new Error(`${name}: ${error.message}`), { code: `${name} ${error.code}` })
  return data
}

/** Called by the scheduler of the database and by nobody else. */
export async function POST(request: NextRequest, { params }: RouteContext<'/api/jobs/[job]'>) {
  const secret = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!secret || !(await call('is_job', { given: secret }))) return new Response(null, { status: 401 })

  const round = JOBS.get((await params).job)
  if (!round) return new Response(null, { status: 404 })
  const stopAt = Date.now() + TIME_TO_SEND
  return Response.json(await withGmail((send) => round({ store: mailStore(call), send, site: request.nextUrl.origin, now: serverNow(), hasTime: () => Date.now() < stopAt })))
}
