import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { chooseMonthStart, saveEmailAlerts, saveProfile, type EmailInput, type ProfileInput } from '@/domain/commands/profile'
import { november, refusal } from '../../../support/november'

const nov = november()
const form: ProfileInput = { name: 'Pocker', occupation: 'student', goal: '1,000', paydays: [1, 20] }
const save = (changed: object) => applyChanges(nov, saveProfile(nov, { ...form, ...changed }))
const refused = (changed: object) => refusal(() => save(changed)) !== null

test('SET-01 the name can be changed, but not to nothing or more than 60 characters', () => {
  expect(save({ name: ' Pim ' }).profile.display_name).toBe('Pim')
  expect([refused({ name: '' }), refused({ name: 'x'.repeat(61) }), refused({ name: 'x'.repeat(60) })]).toEqual([true, true, false])
})
test('SET-03 the saving goal cannot be negative or text', () => {
  expect([refused({ goal: '-1' }), refused({ goal: 'abc' }), save({ goal: '0' }).profile.saving_goal]).toEqual([true, true, 0])
})
test('SET-12 a payday added twice is there once', () => {
  expect(save({ paydays: [20, 15, 15] }).paydays.map((p) => p.day).sort()).toEqual([15, 20])
})
test('SET-13 a payday is a day from 1 to 31', () => {
  expect([0, 1, 31, 32, 1.5].map((day) => refused({ paydays: [day] }))).toEqual([true, false, false, true, true])
})
test('SET-15 the month can start on days 1 to 28 only', () => {
  expect([1, 28, 29, 0].map((day) => refusal(() => chooseMonthStart(nov, { day })) !== null)).toEqual([false, false, true, true])
})

const MAIL: EmailInput = { language: null, log: true, logAt: '20:30', summary: true, every: 'daily', summaryAt: '21:00', limits: true, payments: true, loans: false }
test('SET-11 the time of a mail can be typed', () => {
  const at = (logAt: string) => applyChanges(nov, saveEmailAlerts(nov, { ...MAIL, logAt })).profile.log_reminder_at
  expect([at('07:05'), at('7.05'), refusal(() => at('25:00')), refusal(() => at('24:00'))]).toEqual(['07:05:00', '07:05:00', 'Use a time from 00:00 to 23:59.', 'Use a time from 00:00 to 23:59.'])
})
test('SET-17 the language of mail is separate from the language of the website', () => {
  const { profile } = applyChanges(nov, saveEmailAlerts(nov, { ...MAIL, language: 'th', every: 'weekly' }))
  expect([profile.language, profile.email_language, profile.summary_every, profile.email_loans]).toEqual(['en', 'th', 'weekly', false])
})
