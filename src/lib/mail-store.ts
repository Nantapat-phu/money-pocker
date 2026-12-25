import { addDays, todayInThailand } from '@/domain/dates'
import type { MailPerson } from '@/domain/reports/due-mail'
import type { MailStore } from '@/features/mail/rounds'
import { ledgerOf, type Call } from './call'
import { rowToSatang } from './money-columns'

export const mailStore = (call: Call): MailStore => ({
  people: async (now) => {
    // a reminder set just before midnight can still be about yesterday
    const people = (await call('mail_people', { since: addDays(todayInThailand(now), -1) })) as MailPerson[]
    return people.map((person) => ({ ...person, profile: rowToSatang(person.profile) }))
  },
  ledgerOf: ledgerOf(call),
  claim: async (user, keys, now) => (await call('claim_mail', { owner: user, alerts: keys, sent_at: now.toISOString() })) as number[],
  confirm: async (ids) => void (await call('confirm_mail', { ids })),
  release: async (ids) => void (await call('release_mail', { ids })),
})
