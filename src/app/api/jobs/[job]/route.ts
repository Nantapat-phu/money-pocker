import type { NextRequest } from 'next/server'
import { forecastRound } from '@/features/forecast/round'
import { dailyRound, eveningRound, type Tools } from '@/features/mail/rounds'
import type { Call } from '@/lib/call'
import { supabaseSecret } from '@/lib/env'
import { forecastStore } from '@/lib/forecast-store'
import { withGmail } from '@/lib/gmail'
import { mailStore } from '@/lib/mail-store'
import { askModel } from '@/lib/ml'
import { adminClient } from '@/lib/supabase/admin'
import { serverNow } from '@/lib/today'

/** The users come one by one, so many of them take a while. */
export const maxDuration = 300
/** After this nobody new is started, so that the last one is not cut off. */
const TIME_TO_WORK = 200_000

const call: Call = async (name, input) => {
  const { data, error } = await adminClient().rpc(name, input)
  // the code of the database goes in the log, its message can hold more than that
  if (error) throw Object.assign(new Error(`${name}: ${error.message}`), { code: `${name} ${error.code}` })
  return data
}

type Job = (tools: Pick<Tools, 'site' | 'now' | 'hasTime'>) => Promise<object>
const byMail = (round: (tools: Tools) => Promise<object>): Job => (tools) => withGmail((send) => round({ ...tools, store: mailStore(call), send }))
const JOBS = new Map<string, Job>([
  ['evening', byMail(eveningRound)],
  ['daily', byMail(dailyRound)],
  ['forecast', ({ site, ...tools }) => forecastRound({ ...tools, store: forecastStore(call), ask: askModel({ site, secret: supabaseSecret() }) })],
])

/** Called by the scheduler of the database and by nobody else. */
export async function POST(request: NextRequest, { params }: RouteContext<'/api/jobs/[job]'>) {
  const secret = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!secret || !(await call('is_job', { given: secret }))) return new Response(null, { status: 401 })

  const job = JOBS.get((await params).job)
  if (!job) return new Response(null, { status: 404 })
  const stopAt = Date.now() + TIME_TO_WORK
  return Response.json(await job({ site: request.nextUrl.origin, now: serverNow(), hasTime: () => Date.now() < stopAt }))
}
