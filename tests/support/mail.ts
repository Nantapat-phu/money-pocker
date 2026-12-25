import type { AlertKey } from '@/domain/reports/alerts'
import { addDays, todayInThailand } from '@/domain/dates'
import type { MailPerson } from '@/domain/reports/due-mail'
import type { Day, Ledger, Notification } from '@/domain/types'
import type { MailStore, Post } from '@/features/mail/rounds'

/** 21:00 in Thailand. */
export const at = (day: Day, time: string) => new Date(`${day}T${time}:00+07:00`)

/** A post office that keeps everything in memory. `fails` says which addresses it cannot reach. */
export function postOffice(ledgers: Record<string, Ledger>, fails: (to: string) => boolean = () => false) {
  const posts: Post[] = []
  let id = 0
  const claims = new Map<number, Date>()
  const store: MailStore = {
    people: async (now) =>
      Object.entries(ledgers).map(([name, ledger]): MailPerson => {
        const since = addDays(todayInThailand(now), -1)
        return {
          id: name, email: `${name}@example.com`, joined_at: '2026-01-01T00:00:00Z', profile: ledger.profile,
          logged: [...ledger.transactions.map((t) => t.happened_on), ...ledger.no_spend_days.map((d) => d.day)].filter((day) => day >= since),
          sent: ledger.notifications.filter((n) => n.emailed_at && n.period_on >= since).map((n) => ({ topic: n.topic, day: n.period_on })),
        } // prettier-ignore
      }),
    ledgerOf: async (name) => ledgers[name] ?? null,
    claim: async (name, keys, now) => {
      const ledger = ledgers[name]!
      const same = (a: Pick<Notification, 'topic' | 'subject' | 'period_on'>, b: typeof a) => a.topic === b.topic && a.subject === b.subject && a.period_on === b.period_on
      const added = keys.filter((key) => !ledger.notifications.some((n) => same(n, key as AlertKey))).map((key) => ({ ...key, id: ++id, emailed_at: null, dismissed_at: null }))
      const claimed: number[] = []
      const notifications = [...ledger.notifications, ...added]
      for (const n of notifications) {
        const last = claims.get(n.id)
        if (n.emailed_at || n.dismissed_at || (last && now.getTime() - last.getTime() < 9 * 60_000) || !keys.some((key) => same(n, key))) continue
        claimed.push(n.id)
        claims.set(n.id, now)
      }
      ledgers[name] = { ...ledger, notifications }
      return claimed
    },
    confirm: async (ids) => {
      const mark = (n: Notification) => (ids.includes(n.id) ? { ...n, emailed_at: claims.get(n.id)!.toISOString() } : n)
      for (const [name, ledger] of Object.entries(ledgers)) ledgers[name] = { ...ledger, notifications: ledger.notifications.map(mark) }
    },
    release: async (ids) => {
      for (const id of ids) claims.delete(id)
    },
  }
  const send = async (post: Post) => {
    if (fails(post.to)) throw new Error('Gmail is not there')
    posts.push(post)
  }
  return { posts, tools: (now: Date) => ({ store, send, now, site: 'https://money-pocker.example', hasTime: () => true }) }
}
/** What a reader sees of a mail. */
export const textOf = (html: string) =>
  html.replace(/<title>[^<]*<\/title>|<[^>]+>/g, '\n').replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code))).replace(/\n\s*/g, '\n').trim()
