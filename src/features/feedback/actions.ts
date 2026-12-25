'use server'

import { headers } from 'next/headers'
import { unauthorized } from 'next/navigation'
import { after } from 'next/server'
import { msg, RuleError } from '@/domain/errors'
import { noteToSite } from '@/lib/gmail'
import { adminClient } from '@/lib/supabase/admin'
import { userClient } from '@/lib/supabase/server'
import { currentUser } from '@/lib/user-ledger'
import type { Refusal } from '../site/actions'
import { feedbackNote, feedbackRow } from './feedback'
import { limitPerSender } from './limit-per-sender'

const DEMO_IS_FULL = msg('The demo has sent a lot of messages today. Please try again tomorrow.')
const mayVisitorSend = limitPerSender(5)

/** What was wrong with it, or null when it is kept. */
export async function sendFeedback(input: object): Promise<Refusal | null> {
  if (!(await currentUser())) unauthorized()
  return keep(input, await userClient(), false)
}

/** The same without an account. Anybody can call this, so the database limits how many come in. */
export async function sendDemoFeedback(input: object): Promise<Refusal | null> {
  return keep(input, adminClient(), true)
}

async function keep(input: object, db: ReturnType<typeof adminClient>, isDemo: boolean): Promise<Refusal | null> {
  try {
    const sender = await headers()
    const row = feedbackRow(Object(input), sender.get('user-agent') ?? '')
    // the host of the site writes the first address itself
    if (isDemo && !mayVisitorSend(sender.get('x-forwarded-for')?.split(',')[0] ?? '', Date.now())) throw new RuleError(DEMO_IS_FULL)
    const { error } = await db.from('feedback').insert(row)
    if (error?.message === 'feedback_daily_limit')
      throw new RuleError(isDemo ? DEMO_IS_FULL : msg('You have sent 10 messages today. Please try again tomorrow.'))
    if (error) throw new Error(`feedback: ${error.message}`)
    // it is kept already, so a mail that fails does not trouble the sender
    after(() => noteToSite(feedbackNote(row, isDemo)).catch(({ code, name }) => console.error('the mail about feedback failed:', code ?? name)))
    return null
  } catch (error) {
    if (error instanceof RuleError) return { message: error.message, params: error.params, field: error.field }
    throw error
  }
}
