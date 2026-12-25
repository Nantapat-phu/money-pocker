import { addDays, todayInThailand } from '../dates'
import { endsWith, type Every } from './summary'
import type { Day, Profile } from '../types'

/** What the evening round needs to know of a user, without their money. */
export type MailPerson = {
  id: string
  email: string
  joined_at: string
  profile: Profile
  /** The days since yesterday that have an entry or are marked as no spending. */
  logged: Day[]
  /** The mail that went out for the days since yesterday. */
  sent: { topic: string; day: Day }[]
}

/** The scheduler calls every 5 minutes. After a longer stop, a mail this late is still better than none. */
const LATEST = 30 * 60_000
/** A time in the night is still about the day before, for somebody who is up that late. */
const NIGHT_ENDS = '05:00'

/** The day whose `time` came just now, or null. A time just before midnight can belong to yesterday. */
function dayAt(time: string, now: Date, joined_at: string): Day | null {
  const today = todayInThailand(now)
  const came = [today, addDays(today, -1)].find((day) => {
    const at = Date.parse(`${day}T${time.slice(0, 5)}:00+07:00`)
    return now.getTime() >= at && now.getTime() - at < LATEST && Date.parse(joined_at) <= at
  })
  return came && time < NIGHT_ENDS ? addDays(came, -1) : (came ?? null)
}
const wasSent = ({ sent }: MailPerson, topic: string, day: Day) => sent.some((s) => s.topic === topic && s.day === day)

/** The day to remind of, when nothing was logged on it. */
export function reminderDue(person: MailPerson, now: Date): Day | null {
  const { profile, joined_at, logged } = person
  const day = profile.email_log_reminder ? dayAt(profile.log_reminder_at, now, joined_at) : null
  return day && !logged.includes(day) && !wasSent(person, 'log_reminder', day) ? day : null
}

/** The summary that goes out now: how often it comes, and the last day it is about. */
export function summaryDue(person: MailPerson, now: Date): { every: Every; day: Day } | null {
  const { profile, joined_at } = person
  const day = profile.email_summary ? dayAt(profile.summary_at, now, joined_at) : null
  return day && endsWith(profile.summary_every, day, profile) && !wasSent(person, 'money_summary', day) ? { every: profile.summary_every, day } : null
}
