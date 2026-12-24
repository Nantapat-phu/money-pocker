import { alertsOf, keyOf, partOfKey, type Alert, type AlertKey } from '@/domain/alerts'
import { backupDue } from '@/domain/backup'
import { todayInThailand } from '@/domain/dates'
import { reminderDue, summaryDue, type MailPerson } from '@/domain/due-mail'
import { summaryOf } from '@/domain/summary'
import type { Day, Ledger, NotificationTopic, Profile } from '@/domain/types'
import { loadDictionary } from '@/i18n/translate'
import { wordsIn, type Words } from '@/i18n/words'
import { backupFile } from './backup-file'
import { page, type Mail } from './layout'
import { backupMail, moneyMail, reminderMail, SETTINGS_LINK, summaryMail } from './mails'

export type MailKey = { topic: NotificationTopic; subject: string; period_on: Day }
export type MailStore = {
  people: (now: Date) => Promise<MailPerson[]>
  /** null when the account was deleted in the meantime. */
  ledgerOf: (user: string) => Promise<Ledger | null>
  /** Writes down that these go out now, and answers with the ids of the ones nobody sent before. A claim without a word after it runs out. */
  claim: (user: string, keys: MailKey[], now: Date) => Promise<number[]>
  /** They went out. */
  confirm: (ids: number[]) => Promise<void>
  /** They did not go out after all, so they can be tried again. */
  release: (ids: number[]) => Promise<void>
}
export type File = { filename: string; content: Buffer }
export type Post = { to: string; subject: string; html: string; attachments?: File[] }
export type Tools = { store: MailStore; send: (post: Post) => Promise<void>; site: string; now: Date; /** false when the round has to stop. The next one goes on with the rest. */ hasTime: () => boolean }
export type Outcome = { sent: number; failed: number }

const languageOf = ({ email_language, language }: Profile) => email_language ?? language

/** The reminder to log and the summary, at the time each user has chosen. Runs every 5 minutes. */
export async function eveningRound(tools: Tools): Promise<Outcome> {
  const { store, now, site } = tools
  return forEveryone(tools, await store.people(now), async (person) => {
    const { id, profile } = person
    let sent = 0
    const day = reminderDue(person, now)
    if (day) sent += await post(tools, person, [{ topic: 'log_reminder', subject: '', period_on: day }], (words) => reminderMail(day, profile.log_reminder_at, { words, site }))
    const due = summaryDue(person, now)
    const ledger = due && (await store.ledgerOf(id))
    if (due && ledger) sent += await post(tools, person, [{ topic: 'money_summary', subject: '', period_on: due.day }], (words) => summaryMail(summaryOf(ledger, due.every, due.day), ledger, profile.summary_at, { words, site }))
    return sent
  })
}

const SWITCH = { limit_near: 'email_limits', limit_over: 'email_limits', wants_forecast: 'email_limits', payment_due: 'email_payments', loan_due: 'email_loans' } as const

/** Everything about money that is new, in one mail a day, and the backup when it is time. Runs a few times each evening, for what an earlier one missed. */
export async function dailyRound(tools: Tools): Promise<Outcome> {
  const { store, now, site } = tools
  const today = todayInThailand(now)
  return forEveryone(tools, await store.people(now), async (person) => {
    const ledger = await store.ledgerOf(person.id)
    if (!ledger) return 0
    let sent = 0
    const alerts = alertsToSend(ledger, today)
    if (alerts.length) sent += await post(tools, person, alerts.map(partOfKey), (words) => moneyMail(alerts, today, { words, site }))
    const month = backupDue(ledger, today)
    if (month) sent += await post(tools, person, [{ topic: 'backup', subject: '', period_on: month }], (words) => backupMail(ledger, { words, site }), () => backupFile(ledger, today))
    return sent
  })
}
/** What is new since the last mail. Nothing on a day that already had one. */
function alertsToSend(ledger: Ledger, today: Day): Alert[] {
  const told = ledger.notifications.filter((n) => n.topic in SWITCH)
  if (told.some((n) => n.emailed_at && todayInThailand(new Date(n.emailed_at)) === today)) return []
  const done = new Set(told.filter((n) => n.emailed_at || n.dismissed_at).map((n) => keyOf(n as AlertKey)))
  return alertsOf(ledger, today).filter((alert) => !done.has(keyOf(alert)) && ledger.profile[SWITCH[alert.topic]])
}

/** Claims first and sends then, so two rounds at the same time cannot both send it. Answers with how many went out. */
async function post({ store, send, site, now }: Tools, person: MailPerson, keys: MailKey[], write: (words: Words) => Mail, attach?: () => Promise<File>): Promise<number> {
  const language = languageOf(person.profile)
  const words = wordsIn(language, await loadDictionary(language))
  const mail = write(words)
  const html = page(mail, { language, site, settings: words.t(SETTINGS_LINK) })
  const attachments = attach && [await attach()]
  const claimed = await store.claim(person.id, keys, now)
  if (!claimed.length) return 0
  try {
    await send({ to: person.email, subject: mail.subject, html, ...(attachments && { attachments }) })
  } catch (error) {
    await store.release(claimed)
    throw error
  }
  await store.confirm(claimed)
  return 1
}

/** The trouble of one user does not stop the others. */
async function forEveryone({ hasTime }: Tools, people: MailPerson[], work: (person: MailPerson) => Promise<number>): Promise<Outcome> {
  const outcome = { sent: 0, failed: 0 }
  for (const person of people) {
    if (!hasTime()) break
    try {
      outcome.sent += await work(person)
    } catch (error) {
      // no address and no amounts in the log, and the message of a mail server can hold both
      const { code, responseCode, name } = error as Error & { code?: string; responseCode?: number }
      console.error(`mail for ${person.id} failed:`, code ?? name, responseCode ?? '')
      outcome.failed += 1
    }
  }
  return outcome
}
