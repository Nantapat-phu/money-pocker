import pg from 'pg'
import { afterAll, expect, test } from 'vitest'
import { feedbackRow } from '@/features/feedback/feedback'
import { as, asAdmin, closePool, newUser } from './client'
import { DATABASE } from './setup'

afterAll(closePool)

const row = feedbackRow({ kind: 'hard_to_use', message: '😀'.repeat(1000), section: 'goals', screen: '390x844' }, 'Safari')
const send = (user: string) =>
  as(user, 'insert into public.feedback (kind, message, page, screen_size, browser) values ($1, $2, $3, $4, $5)', [row.kind, row.message, row.page, row.screen_size, row.browser])

test('FBK-02 FBK-06 a user can send 10 messages in 24 hours, and somebody else is not held back', async () => {
  const user = await newUser()
  for (let i = 0; i < 10; i++) await send(user)
  await expect(send(user)).rejects.toThrow('feedback_daily_limit')
  await send(await newUser())

  const first = `(select min(id) from public.feedback where user_id = $1)`
  await asAdmin(`update public.feedback set created_at = now() - interval '24 hours 1 minute' where id = ${first}`, [user])
  await send(user)
  await expect(send(user)).rejects.toThrow('feedback_daily_limit')
})

test('FBK-06 two messages at the same moment do not get past the limit', async () => {
  const user = await newUser()
  for (let i = 0; i < 9; i++) await send(user)
  const first = new pg.Client(DATABASE)
  await first.connect()
  try {
    await first.query('begin')
    await first.query(`insert into public.feedback (user_id, kind, message, page) values ($1, 'idea', 'x', 'Goals')`, [user])
    const second = send(user).then(() => 'sent', (error: Error) => error.message)
    await asAdmin('select pg_sleep(0.2)')
    await first.query('commit')
    expect(await second).toContain('feedback_daily_limit')
  } finally {
    await first.end()
  }
})
