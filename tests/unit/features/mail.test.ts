import readExcel from 'read-excel-file/node'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Ledger, Profile } from '@/domain/types'
import { dailyRound, eveningRound } from '@/features/mail/rounds'
import { at, postOffice, textOf } from '../../support/mail'
import { B, CATEGORY, entry, november } from '../../support/november'

const nov = november()
const with_ = (profile: Partial<Profile>, more: Partial<Ledger> = {}): Ledger => ({ ...nov, ...more, profile: { ...nov.profile, ...profile } })
const quiet = { email_summary: false, email_log_reminder: false }
const untilDay = (day: string) => nov.transactions.filter((t) => t.happened_on <= day)

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => vi.restoreAllMocks())

describe('money alerts', () => {
  const evening = at('2026-11-23', '19:00')

  test('NOT-15, NOT-17 everything new comes in one mail a day, to the address of the user', async () => {
    const { posts, tools } = postOffice({ pocker: nov })
    expect(await dailyRound(tools(evening))).toEqual({ sent: 1, failed: 0 })
    expect(await dailyRound(tools(at('2026-11-23', '21:00')))).toEqual({ sent: 0, failed: 0 })
    expect(posts.map((p) => [p.to, p.subject])).toEqual([['pocker@example.com', 'Shopping is ฿190 over its limit, and 4 more things']])
    const text = textOf(posts[0]!.html)
    for (const part of ['It is Monday 23 November.', 'Spent ฿690 of ฿500', '฿190 over', 'Entertainment', '฿80 left', 'Cloud storage', 'Renews on Wednesday 25 November', '฿35']) expect(text).toContain(part)
    // the loan is due on the next day, and nothing else is new then
    expect(await dailyRound(tools(at('2026-11-24', '19:00')))).toEqual({ sent: 1, failed: 0 })
    expect(posts[1]!.subject).toBe('Mint pays you back ฿300')
  })
  test('NOT-16 each kind can be turned off alone, and stays in the bell', async () => {
    const people = { pocker: with_({ email_payments: false }) }
    const { posts, tools } = postOffice(people)
    await dailyRound(tools(evening))
    expect(textOf(posts[0]!.html)).toContain('Shopping')
    expect(textOf(posts[0]!.html)).not.toContain('Cloud storage')
    expect(people.pocker.notifications.map((n) => n.topic)).not.toContain('payment_due')
  })
  test('what was dismissed in the site is not sent any more', async () => {
    const dismissed = { id: 1, topic: 'limit_over' as const, subject: `category:${CATEGORY.Shopping}`, period_on: '2026-11-01', emailed_at: null, dismissed_at: '2026-11-22' }
    const { posts, tools } = postOffice({ pocker: { ...nov, notifications: [dismissed] } })
    await dailyRound(tools(evening))
    expect(textOf(posts[0]!.html)).not.toContain('Shopping')
  })
  test('NOT-18 a mail that failed goes out on the next day, once', async () => {
    let isDown = true
    const people = { pocker: with_({ email_payments: false, email_loans: false }) }
    const { posts, tools } = postOffice(people, () => isDown)
    expect(await dailyRound(tools(evening))).toEqual({ sent: 0, failed: 1 })
    expect(people.pocker.notifications.every((n) => n.emailed_at === null && n.dismissed_at === null)).toBe(true)
    isDown = false
    await dailyRound(tools(at('2026-11-24', '19:00')))
    await dailyRound(tools(at('2026-11-25', '19:00')))
    expect(posts).toHaveLength(1)
  })
  test('NOT-19 the trouble of one user does not stop the others, and no address is in the log', async () => {
    const { posts, tools } = postOffice({ one: nov, two: nov, three: nov }, (to) => to.startsWith('two'))
    expect(await dailyRound(tools(evening))).toEqual({ sent: 2, failed: 1 })
    expect(posts.map((p) => p.to)).toEqual(['one@example.com', 'three@example.com'])
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('@')
  })
  test('a round that runs out of time leaves the rest to the next one', async () => {
    const { posts, tools } = postOffice({ one: nov, two: nov, three: nov })
    const short = { ...tools(evening), hasTime: () => posts.length < 2 }
    expect(await dailyRound(short)).toEqual({ sent: 2, failed: 0 })
    expect(await dailyRound(tools(at('2026-11-23', '19:10')))).toEqual({ sent: 1, failed: 0 })
    expect(posts.map((p) => p.to)).toEqual(['one@example.com', 'two@example.com', 'three@example.com'])
  })
  test('NOT-18 a round that was cut off while sending does not lose the mail', async () => {
    const people = { pocker: nov }
    const { posts, tools } = postOffice(people)
    const cutOff = { ...tools(evening), send: () => new Promise<void>(() => {}) }
    void dailyRound(cutOff)
    await vi.waitFor(() => expect(people.pocker.notifications).not.toEqual(nov.notifications))
    expect(await dailyRound(tools(at('2026-11-23', '19:05')))).toEqual({ sent: 0, failed: 0 })
    expect(await dailyRound(tools(at('2026-11-23', '19:10')))).toEqual({ sent: 1, failed: 0 })
    expect(posts).toHaveLength(1)
  })
  test('NOT-20, NOT-36 the language of the mail', async () => {
    const languages = { a: with_({}), b: with_({ language: 'th' }), c: with_({ email_language: 'th' }), d: with_({ language: 'th', email_language: 'en' }) }
    const { posts, tools } = postOffice(languages)
    await dailyRound(tools(evening))
    expect(posts.map((p) => /lang="(..)"/.exec(p.html)![1])).toEqual(['en', 'th', 'th', 'en'])
    const thai = textOf(posts[1]!.html)
    expect(thai).toContain('ช้อปปิ้ง')
    expect(thai).toContain('Cloud storage')
  })
  test('NOT-42 every mail also comes as plain text, and says where to turn it off', async () => {
    const { posts, tools } = postOffice({ pocker: { ...with_({ backup_every: 1, email_summary: true, email_log_reminder: true }), subscriptions: [{ ...nov.subscriptions[2]!, name: '<b>Tom & Co</b>' }] } })
    await dailyRound(tools(at('2026-12-01', '19:00')))
    for (const time of ['20:30', '21:00']) await eveningRound(tools(at('2026-12-01', time)))
    expect(posts).toHaveLength(4)
    for (const { text, list } of posts) {
      expect(text).not.toMatch(/&#|style=|\n\s*\n/)
      expect(text).toMatch(/Change emails in Settings: https:\/\/money-pocker.example\/settings$/)
      expect(list.unsubscribe).toBe('https://money-pocker.example/settings')
    }
    expect(posts[0]!.text).toContain('<b>Tom & Co</b>\nWas due on Wednesday 25 November')
  })
  test('NOT-21 a name is shown as text', async () => {
    const name = '<b>Plan</b><script>x</script>'
    const { posts, tools } = postOffice({ pocker: { ...nov, subscriptions: [{ ...nov.subscriptions[2]!, name }] } })
    await dailyRound(tools(evening))
    expect(posts[0]!.html).not.toMatch(/<b>|<script/)
    expect(textOf(posts[0]!.html)).toContain(name)
  })
})

describe('reminder to log', () => {
  const none = { transactions: untilDay('2026-11-21') }
  const only = { email_summary: false }
  const round = async (ledger: Ledger, ...times: [day: string, time: string][]) => {
    const { posts, tools } = postOffice({ pocker: ledger })
    const sent: string[] = []
    for (const [day, time] of times) {
      await eveningRound(tools(at(day, time)))
      if (posts.length > sent.length) sent.push(`${day} ${time}`)
    }
    return { sent, posts }
  }
  const evening = ['20:30', '20:35', '20:40', '20:45', '20:50'].map((time): [string, string] => ['2026-11-22', time])

  test('NOT-24, NOT-25, NOT-26 only when it is on, and nothing is entered for today', async () => {
    expect((await round(with_({ ...only, email_log_reminder: false }, none), ...evening)).sent).toEqual([])
    expect((await round(with_(only), ...evening)).sent).toEqual([])
    expect((await round(with_(only, { ...none, no_spend_days: [{ day: '2026-11-22' }] }), ...evening)).sent).toEqual([])
    const late = entry({ happened_on: '2026-11-21' })
    expect((await round(with_(only, { transactions: [...none.transactions, late] }), ...evening)).sent).toEqual(['2026-11-22 20:30'])
  })
  test('NOT-27 it comes within 10 minutes, once', async () => {
    const { sent, posts } = await round(with_({ ...only, log_reminder_at: '20:32:00' }, none), ...evening)
    expect(sent).toEqual(['2026-11-22 20:35'])
    const text = textOf(posts[0]!.html)
    expect(text).toContain('There is nothing logged for Sunday 22 November.')
    expect(text).toContain('You set this reminder for 20:32.')
    expect(posts[0]!.html).toContain('/add?none=2026-11-22')
  })
  test('NOT-28 another time on the same evening does not send it again', async () => {
    const people = { pocker: with_(only, none) }
    const { posts, tools } = postOffice(people)
    await eveningRound(tools(at('2026-11-22', '20:30')))
    people.pocker = { ...people.pocker, profile: { ...people.pocker.profile, log_reminder_at: '21:00' } }
    await eveningRound(tools(at('2026-11-22', '21:00')))
    expect(posts).toHaveLength(1)
    await eveningRound(tools(at('2026-11-23', '20:30')))
    expect(posts).toHaveLength(1)
    await eveningRound(tools(at('2026-11-23', '21:00')))
    expect(posts).toHaveLength(2)
  })
  test('NOT-29 just before midnight belongs to the day that ended', async () => {
    const { sent, posts } = await round(with_({ ...only, log_reminder_at: '23:58:00' }, none), ['2026-11-22', '23:55'], ['2026-11-23', '00:00'], ['2026-11-23', '00:05'], ['2026-11-24', '00:00'])
    expect(sent).toEqual(['2026-11-23 00:00', '2026-11-24 00:00'])
    expect(textOf(posts[0]!.html)).toContain('Sunday 22 November')
  })
  test('NOT-29 a time in the night is about the day that ended', async () => {
    const { sent, posts } = await round(with_({ ...only, log_reminder_at: '00:30:00' }, none), ['2026-11-22', '00:30'], ['2026-11-23', '00:30'], ['2026-11-23', '00:35'])
    expect(sent).toEqual(['2026-11-23 00:30'])
    expect(textOf(posts[0]!.html)).toContain('Sunday 22 November')
  })
  test('somebody who joined after that time is not reminded on the first day', async () => {
    const { posts, tools } = postOffice({ pocker: with_(only, none) })
    const now = tools(at('2026-11-22', '20:40'))
    const people = async (when: Date) => (await now.store.people(when)).map((p) => ({ ...p, joined_at: at('2026-11-22', '20:36').toISOString() }))
    await eveningRound({ ...now, store: { ...now.store, people } })
    expect(posts).toEqual([])
  })
})

describe('summary', () => {
  const only = { email_log_reminder: false }
  const nights = (first: string, count: number) => Array.from({ length: count }, (_, i) => new Date(at(first, '21:00').getTime() + i * 86_400_000))

  test('NOT-33 every day', async () => {
    const { posts, tools } = postOffice({ pocker: with_(only) })
    for (const time of ['20:55', '21:00', '21:05']) await eveningRound(tools(at('2026-11-22', time)))
    expect(posts.map((p) => p.subject)).toEqual(['Your money today, Sunday 22 November'])
    const text = textOf(posts[0]!.html)
    for (const part of ['You logged 3 entries on Sunday 22 November.', '฿224', 'Transport, Everyday', '฿114', '฿9,499', '1 to 22 November', '฿838', 'Goal ฿1,000', '฿162 more and you reach your saving goal.']) expect(text).toContain(part)
  })
  test('NOT-33 a time in the night is about the day that ended', async () => {
    const { posts, tools } = postOffice({ pocker: with_({ ...only, summary_at: '00:15:00' }) })
    await eveningRound(tools(at('2026-11-23', '00:15')))
    expect(posts.map((p) => p.subject)).toEqual(['Your money today, Sunday 22 November'])
    expect(textOf(posts[0]!.html)).toContain('฿224')
  })
  test('NOT-34 on the last day of the week', async () => {
    const { posts, tools } = postOffice({ pocker: with_({ ...only, summary_every: 'weekly' }) })
    for (const night of nights('2026-11-16', 7)) await eveningRound(tools(night))
    expect(posts.map((p) => p.subject)).toEqual(['Your money this week, 16 to 22 November'])
    const text = textOf(posts[0]!.html)
    for (const part of ['฿1,999', '฿104 more than last week.', 'Food\n32% of the total\n฿635', 'Shopping\n29% of the total\n฿575', 'Entertainment\n14% of the total\n฿270']) expect(text).toContain(part)
  })
  test('NOT-35 on the last day of the month, also when that is the 24th', async () => {
    const october = [
      entry({ happened_on: '2026-09-10', amount: 12_800 * B }),
      entry({ happened_on: '2026-10-01', kind: 'income', category_id: CATEGORY.Allowance, amount: 12_500 * B }),
      entry({ happened_on: '2026-10-05', amount: 12_250 * B }),
    ]
    const people = { pocker: with_({ ...only, summary_every: 'monthly' }, { transactions: october }) }
    const { posts, tools } = postOffice(people)
    for (const night of nights('2026-10-01', 31)) await eveningRound(tools(night))
    expect(posts.map((p) => p.subject)).toEqual(['Your money in October'])
    const text = textOf(posts[0]!.html)
    for (const part of ['฿12,250', '฿550 less than September. Keep it going.', 'Money saved\nGoal ฿1,000\n฿250']) expect(text).toContain(part)

    const other = postOffice({ pocker: with_({ ...only, summary_every: 'monthly', month_start_day: 25 }, { transactions: october }) })
    for (const night of nights('2026-10-01', 31)) await eveningRound(other.tools(night))
    expect(other.posts.map((p) => p.subject)).toEqual(['Your money in October'])
    expect(textOf(other.posts[0]!.html)).toContain('25 September to 24 October')
  })
  test('a new user with nothing in it gets a mail that makes sense', async () => {
    for (const summary_every of ['daily', 'weekly', 'monthly'] as const) {
      const { posts, tools } = postOffice({ pocker: with_({ ...only, summary_every, saving_goal: 0 }, { transactions: [], bills: [], subscriptions: [], installments: [], loans: [] }) })
      for (const night of nights('2026-11-30', 1)) await eveningRound(tools(night))
      if (summary_every === 'weekly') continue // that week ends on 6 December
      expect(posts).toHaveLength(1)
      expect(posts[0]!.html).not.toMatch(/NaN|Infinity|undefined|null/)
    }
  })
  test('the reminder is off for the ones who only want the summary', async () => {
    const { posts, tools } = postOffice({ pocker: with_(quiet) })
    await eveningRound(tools(at('2026-11-22', '21:00')))
    expect(posts).toEqual([])
  })
})

describe('backup', () => {
  // no alerts, so that only the backup goes out
  const only = { email_limits: false, email_payments: false, email_loans: false }
  const nightsOf2027 = Array.from({ length: 365 }, (_, i) => new Date(at('2027-01-01', '19:00').getTime() + i * 86_400_000))
  const daysOf = async (profile: Partial<Profile>) => {
    const { posts, tools } = postOffice({ pocker: with_({ ...only, ...profile }) })
    const days: string[] = []
    for (const night of nightsOf2027) if ((await dailyRound(tools(night))).sent) days.push(night.toISOString().slice(5, 10))
    return { days, posts }
  }

  test('NOT-37 it comes only as often as the user chose', async () => {
    expect((await daysOf({ backup_every: 0 })).days).toEqual([])
    expect((await daysOf({ backup_every: 1 })).days).toHaveLength(12)
    expect((await daysOf({ backup_every: 3 })).days).toEqual(['01-01', '04-01', '07-01', '10-01'])
    expect((await daysOf({ backup_every: 6 })).days).toEqual(['01-01', '07-01'])
    // the month named July starts on 25 June or on 25 July, as the rest of the site counts it
    const { days } = await daysOf({ backup_every: 6, month_start_day: 25 })
    expect(days).toHaveLength(2)
    expect(days.every((day) => day.endsWith('-25'))).toBe(true)
  })
  test('NOT-38 the file holds every entry', async () => {
    const { posts, tools } = postOffice({ pocker: with_({ ...only, backup_every: 1 }), empty: with_({ ...only, backup_every: 1 }, { transactions: [], bills: [], loans: [] }) })
    await dailyRound(tools(at('2027-01-01', '19:00')))
    expect(posts.map((p) => [p.to, p.subject])).toEqual([['pocker@example.com', 'Your Money Pocker backup']])
    expect(textOf(posts[0]!.html)).toContain(`all ${nov.transactions.length} entries, from 1 November 2026 to 22 November 2026`)
    expect(textOf(posts[0]!.html)).toContain('Import can read spending and income back into the site, up to 5,000 rows at a time.')
    const [file] = posts[0]!.attachments!
    expect(file!.filename).toBe('money-pocker-backup-2027-01-01.xlsx')
    const [sheet] = await readExcel(file!.content)
    expect(sheet!.data).toHaveLength(nov.transactions.length + 1)
  })
  test('NOT-38 the file is in the language of the site, whatever the mail is in', async () => {
    const heads = await Promise.all([{ language: 'th', email_language: 'en' } as const, { language: 'en', email_language: 'th' } as const].map(async (languages) => {
      const { posts, tools } = postOffice({ pocker: with_({ ...only, ...languages, backup_every: 1 }) })
      await dailyRound(tools(at('2027-01-01', '19:00')))
      return (await readExcel(posts[0]!.attachments![0]!.content))[0]!.data[0]![0]
    })) // prettier-ignore
    expect(heads).toEqual(['วันที่', 'Date'])
  })
  test('NOT-39 one that failed is sent on a later day, once', async () => {
    let isDown = true
    const { posts, tools } = postOffice({ pocker: with_({ ...only, backup_every: 6 }) }, () => isDown)
    expect(await dailyRound(tools(at('2027-01-01', '19:00')))).toEqual({ sent: 0, failed: 1 })
    expect(await dailyRound(tools(at('2027-01-02', '19:00')))).toEqual({ sent: 0, failed: 1 })
    isDown = false
    expect(await dailyRound(tools(at('2027-01-03', '19:00')))).toEqual({ sent: 1, failed: 0 })
    expect(await dailyRound(tools(at('2027-01-04', '19:00')))).toEqual({ sent: 0, failed: 0 })
    expect(posts).toHaveLength(1)
  })
})
