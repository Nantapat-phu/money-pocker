import { afterAll, describe, expect, test } from 'vitest'
import type { AlertKey } from '@/domain/reports/alerts'
import { EMPTY_LEDGER } from '@/domain/empty-ledger'
import type { Notification } from '@/domain/types'
import { dailyRound, eveningRound, type Post } from '@/features/mail/rounds'
import type { Call } from '@/lib/call'
import { mailStore } from '@/lib/mail-store'
import { at } from '../support/mail'
import { as, asAdmin, asService, closePool, idsOf, load, newUser, run } from './client'

afterAll(closePool)

const FUNCTIONS: Record<string, string> = {
  mail_people: 'public.mail_people(since => $1)',
  ledger_of: 'public.ledger_of(owner => $1)',
  claim_mail: 'public.claim_mail(owner => $1, alerts => $2, sent_at => $3)',
  confirm_mail: 'public.confirm_mail(ids => $1)',
  release_mail: 'public.release_mail(ids => $1)',
}
const call: Call = async (name, input) => {
  const values = Object.values(input).map((value) => (name === 'claim_mail' && Array.isArray(value) ? JSON.stringify(value) : value))
  return (await asService<{ r: unknown }>(`select ${FUNCTIONS[name]} r`, values))[0]!.r
}
const turnOn = (user: string) => asAdmin('update public.profiles set email_limits = true, email_payments = true, email_loans = true where user_id = $1', [user])
/** A user with an address, and a post office that only looks after this one. Mail about limits, payments and loans is on. */
async function mailUser({ isNew = false } = {}) {
  const user = await newUser()
  await asAdmin('update auth.users set email = $2, email_confirmed_at = now() where id = $1', [user, `${user}@example.com`])
  await asAdmin(`update public.profiles set created_at = '2026-01-01' where user_id = $1`, [user])
  if (!isNew) await turnOn(user)
  const posts: Post[] = []
  const store = mailStore(call)
  const onlyThis = { ...store, people: async (now: Date) => (await store.people(now)).filter((person) => person.id === user) }
  const tools = (now: Date, send = async (post: Post) => void posts.push(post)) => ({ store: onlyThis, send, site: 'https://money-pocker.example', now, hasTime: () => true })
  return { user, id: await idsOf(user), posts, tools, store }
}
const spend = (user: string, id: Record<string, number>, amount: string, day: string) =>
  run(user, 'addEntry', { kind: 'expense', amount, name: 'Shoes', categoryId: id.Shopping!, accountId: id.Cash!, day, note: '' }, day)

describe('scheduled mail', () => {
  test('NOT-06 the same subject is never sent twice in one month', async () => {
    const { user, id, posts, tools } = await mailUser()
    await run(user, 'setSpendingLimit', { categoryId: id.Shopping!, amount: '500', opened: null }, '2026-11-02')
    await spend(user, id, '690', '2026-11-20')
    for (const day of ['2026-11-22', '2026-11-23', '2026-11-24']) await dailyRound(tools(at(day, '19:00')))
    const over = posts.filter((post) => post.html.includes('over'))
    expect(over).toHaveLength(1)
    expect(over[0]!.to).toBe(`${user}@example.com`)
    await spend(user, id, '600', '2026-12-01')
    await dailyRound(tools(at('2026-12-01', '19:00')))
    expect(posts.filter((post) => post.html.includes('over'))).toHaveLength(2)
  })
  test('two rounds at the same time send one mail', async () => {
    const { user, id, posts, tools } = await mailUser()
    await run(user, 'setSpendingLimit', { categoryId: id.Shopping!, amount: '500', opened: null }, '2026-11-02')
    await spend(user, id, '690', '2026-11-20')
    await Promise.all([1, 2, 3].map(() => dailyRound(tools(at('2026-11-22', '19:00')))))
    expect(posts).toHaveLength(1)
  })
  test('a mail that failed can be sent again, a dismissed alert not', async () => {
    const { user, id, posts, tools } = await mailUser()
    await run(user, 'setSpendingLimit', { categoryId: id.Shopping!, amount: '500', opened: null }, '2026-11-02')
    await spend(user, id, '690', '2026-11-20')
    expect(await dailyRound(tools(at('2026-11-22', '19:00'), () => Promise.reject(new Error('no'))))).toEqual({ sent: 0, failed: 1 })
    const alerts: Notification[] = (await load(user)).notifications
    expect(alerts.length).toBeGreaterThan(0)
    for (const alert of alerts) expect(alert).toMatchObject({ emailed_at: null, dismissed_at: null })
    await run(user, 'dismissAlerts', { alerts: alerts.map(({ topic, subject, period_on }) => ({ topic, subject, period_on })) as AlertKey[] })
    expect(await dailyRound(tools(at('2026-11-23', '19:00')))).toEqual({ sent: 0, failed: 0 })
    expect(posts).toEqual([])
  })
  test('NOT-18 a claim of a round that stopped halfway runs out', async () => {
    const { user, posts, tools, store } = await mailUser()
    const keys = [{ topic: 'log_reminder' as const, subject: '', period_on: '2026-11-22' }]
    const [id] = await store.claim(user, keys, at('2026-11-22', '20:30'))
    expect(await store.claim(user, keys, at('2026-11-22', '20:35'))).toEqual([])
    expect(await store.claim(user, keys, at('2026-11-22', '20:40'))).toEqual([id])
    await store.confirm([id!])
    // too late to take back
    await store.release([id!])
    expect(await store.claim(user, keys, at('2026-11-23', '20:30'))).toEqual([])
    expect((await load(user)).notifications).toMatchObject([{ id: Number(id), emailed_at: expect.any(String) }])
    await asAdmin(`update public.profiles set email_log_reminder = true, log_reminder_at = '20:30' where user_id = $1`, [user])
    await eveningRound(tools(at('2026-11-22', '20:45')))
    expect(posts).toEqual([])
  })
  test('NOT-39 the backup is claimed like the alerts, and holds what is saved', async () => {
    const { user, id, posts, tools } = await mailUser()
    await spend(user, id, '690', '2026-11-20')
    await asAdmin('update public.profiles set email_limits = false, backup_every = 1 where user_id = $1', [user])
    const day = new Date().toISOString().slice(0, 8)
    await Promise.all([1, 2].map(() => dailyRound(tools(at(`${day}01`, '19:00')))))
    await dailyRound(tools(at(`${day}02`, '19:00')))
    expect(posts.map((post) => [post.subject, post.attachments?.length])).toEqual([['Your Money Pocker backup', 1]])
  })
  test('NOT-43 every kind of mail is off until the user turns it on', async () => {
    const { user, id, posts, tools } = await mailUser({ isNew: true })
    await run(user, 'setSpendingLimit', { categoryId: id.Shopping!, amount: '500', opened: null }, '2026-11-02')
    await spend(user, id, '690', '2026-11-20')
    for (const time of ['20:30', '21:00']) await eveningRound(tools(at('2026-11-22', time)))
    await dailyRound(tools(at('2026-11-22', '19:00')))
    expect(posts).toEqual([])
    const { profile } = await load(user)
    // the demo and the database start the same, apart from the unit of money
    expect(profile).toEqual({ ...EMPTY_LEDGER.profile, display_name: profile.display_name, saving_goal: 1000 })
    await turnOn(user)
    await dailyRound(tools(at('2026-11-23', '19:00')))
    expect(posts).toHaveLength(1)
  })
  test('the evening round knows what was logged and what went out', async () => {
    const { user, id, posts, tools, store } = await mailUser()
    await asAdmin(`update public.profiles set email_log_reminder = true, log_reminder_at = '20:30' where user_id = $1`, [user])
    await eveningRound(tools(at('2026-11-22', '20:30')))
    await eveningRound(tools(at('2026-11-22', '20:35')))
    expect(posts).toHaveLength(1)
    await spend(user, id, '10', '2026-11-23')
    await eveningRound(tools(at('2026-11-23', '20:30')))
    expect(posts).toHaveLength(1)
    const person = (await store.people(at('2026-11-23', '20:30'))).find((p) => p.id === user)!
    expect(person).toMatchObject({ logged: ['2026-11-23'], sent: [{ topic: 'log_reminder', day: '2026-11-22' }] })
  })
  test('the ledger of a user holds nothing of anybody else, and nothing is left when the account is gone', async () => {
    const [one, two] = [await mailUser(), await mailUser()]
    await spend(one.user, one.id, '10', '2026-11-20')
    expect((await one.store.ledgerOf(one.user))!.transactions).toHaveLength(1)
    expect((await one.store.ledgerOf(two.user))!.transactions).toEqual([])
    await asAdmin('delete from auth.users where id = $1', [one.user])
    expect(await one.store.ledgerOf(one.user)).toBeNull()
  })
  test('NOT-22 users and visitors cannot reach the functions or the secret', async () => {
    const user = await newUser()
    const inputs = [`public.is_job('x')`, `public.mail_people('2026-11-22')`, `public.ledger_of('${user}')`, `public.claim_mail('${user}', '[]', now())`, `public.confirm_mail('{1}')`, `public.release_mail('{1}')`]
    for (const who of [user, null]) {
      for (const input of inputs) await expect(as(who, `select ${input}`)).rejects.toThrow('permission denied')
      await expect(as(who, 'select * from private.job_secret')).rejects.toThrow('permission denied')
    }
    await expect(asService('select * from private.job_secret')).rejects.toThrow('permission denied')
    const [{ secret }] = (await asAdmin<{ secret: string }>('select secret from private.job_secret')) as [{ secret: string }]
    expect(secret).toMatch(/^[0-9a-f]{64}$/)
    expect((await asService(`select public.is_job($1) r, public.is_job('wrong') w, public.is_job(null) n`, [secret]))[0]).toEqual({ r: true, w: false, n: false })
  })
  test('NOT-41 an address that nobody confirmed gets no mail', async () => {
    const { user, store } = await mailUser()
    const isThere = async () => (await store.people(at('2026-11-22', '19:00'))).some((person) => person.id === user)
    expect(await isThere()).toBe(true)
    await asAdmin('update auth.users set email_confirmed_at = null where id = $1', [user])
    expect(await isThere()).toBe(false)
  })
})
