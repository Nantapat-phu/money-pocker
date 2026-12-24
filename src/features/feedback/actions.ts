'use server'

import { headers } from 'next/headers'
import { unauthorized } from 'next/navigation'
import { msg, RuleError } from '@/domain/errors'
import { userClient } from '@/lib/supabase/server'
import { currentUser } from '@/lib/user-ledger'
import type { Refusal } from '../site/actions'
import { feedbackRow } from './feedback'

/** What was wrong with it, or null when it is kept. */
export async function sendFeedback(input: object): Promise<Refusal | null> {
  if (!(await currentUser())) unauthorized()
  try {
    const row = feedbackRow(Object(input), (await headers()).get('user-agent') ?? '')
    const { error } = await (await userClient()).from('feedback').insert(row)
    if (error?.message === 'feedback_daily_limit') throw new RuleError(msg('You have sent 10 messages today. Please try again tomorrow.'))
    if (error) throw new Error(`feedback: ${error.message}`)
    return null
  } catch (error) {
    if (error instanceof RuleError) return { message: error.message, params: error.params, field: error.field }
    throw error
  }
}
