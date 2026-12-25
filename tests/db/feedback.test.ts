import pg from 'pg'
import { afterAll, expect, test } from 'vitest'
import { feedbackRow } from '@/features/feedback/feedback'
import { as, asAdmin, asService, closePool, newUser } from './client'
import { DATABASE } from './setup'

afterAll(closePool)

const row = feedbackRow({ kind: 'hard_to_use', message: '😀'.repeat(1000), section: 'goals', screen: '390x844' }, 'Safari')
const INSERT = 'insert into public.feedback (kind, message, page, screen_size, browser) values ($1, $2, $3, $4, $5)'
const VALUES = [row.kind, row.message, row.page, row.screen_size, row.browser]
const send = (user: string) => as(user, INSERT, VALUES)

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

test('FBK-11 the demo can send 20 messages in 24 hours, and only through the server', async () => {
  const sendFromDemo = () => asService(INSERT, VALUES)
  for (let i = 0; i < 20; i++) await sendFromDemo()
  await expect(sendFromDemo()).rejects.toThrow('feedback_daily_limit')
  const user = await newUser()
  await send(user)
  expect(await as(user, 'select user_id from public.feedback')).toHaveLength(1)

  await asAdmin(`update public.feedback set created_at = now() - interval '24 hours 1 minute' where id = (select min(id) from public.feedback where user_id is null)`)
  await sendFromDemo()
  await expect(sendFromDemo()).rejects.toThrow('feedback_daily_limit')

  await expect(as(null, INSERT, VALUES)).rejects.toThrow('permission denied')
  await expect(as(user, `insert into public.feedback (user_id, kind, message, page) values (null, 'idea', 'x', 'Goals')`)).rejects.toThrow('permission denied')
})
