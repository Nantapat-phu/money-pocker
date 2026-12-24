import { addDays, todayInThailand } from '@/domain/dates'
import type { MailPerson } from '@/domain/due-mail'
import type { Ledger } from '@/domain/types'
import type { MailStore } from '@/features/mail/rounds'
import { ledgerToSatang, rowToSatang } from './money-columns'

/** Runs one function of the database with the rights of the server. */
export type Call = (name: string, input: Record<string, unknown>) => Promise<unknown>

export const mailStore = (call: Call): MailStore => ({
  people: async (now) => {
    // a reminder set just before midnight can still be about yesterday
    const people = (await call('mail_people', { since: addDays(todayInThailand(now), -1) })) as MailPerson[]
    return people.map((person) => ({ ...person, profile: rowToSatang(person.profile) }))
  },
  ledgerOf: async (user) => {
    const ledger = (await call('ledger_of', { owner: user })) as Ledger
    return ledger.profile ? ledgerToSatang(ledger) : null
  },
  claim: async (user, keys, now) => (await call('claim_mail', { owner: user, alerts: keys, sent_at: now.toISOString() })) as number[],
  confirm: async (ids) => void (await call('confirm_mail', { ids })),
  release: async (ids) => void (await call('release_mail', { ids })),
})
