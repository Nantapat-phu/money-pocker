'use server'

import { headers } from 'next/headers'
import { unauthorized } from 'next/navigation'
import { after } from 'next/server'
import { msg, RuleError } from '@/domain/errors'
import { noteToSite } from '@/lib/gmail'
import { userClient } from '@/lib/supabase/server'
import { currentUser } from '@/lib/user-ledger'
import type { Refusal } from '../site/actions'
import { feedbackNote, feedbackRow } from './feedback'

/** What was wrong with it, or null when it is kept. */
export async function sendFeedback(input: object): Promise<Refusal | null> {
  if (!(await currentUser())) unauthorized()
  try {
    const row = feedbackRow(Object(input), (await headers()).get('user-agent') ?? '')
    const { error } = await (await userClient()).from('feedback').insert(row)
    if (error?.message === 'feedback_daily_limit') throw new RuleError(msg('You have sent 10 messages today. Please try again tomorrow.'))
    if (error) throw new Error(`feedback: ${error.message}`)
    // it is kept already, so a mail that fails does not trouble the user
    after(() => noteToSite(feedbackNote(row)).catch(({ code, name }) => console.error('the mail about feedback failed:', code ?? name)))
    return null
  } catch (error) {
    if (error instanceof RuleError) return { message: error.message, params: error.params, field: error.field }
    throw error
  }
}
