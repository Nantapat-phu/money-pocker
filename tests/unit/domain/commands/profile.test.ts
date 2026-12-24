import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { chooseMonthStart, saveEmailAlerts, saveProfile, type EmailInput, type ProfileInput } from '@/domain/commands/profile'
import { B, november, refusal } from '../../../support/november'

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
test('DBS-09 only what changed is saved', () => {
  expect(saveProfile(nov, { goal: '800' })).toEqual([{ op: 'update', table: 'profiles', match: {}, set: { saving_goal: 800 * B }, count: 1 }])
  expect(saveProfile(nov, {})).toEqual([])
})
test('SET-13 a payday is a day from 1 to 31', () => {
  expect([0, 1, 31, 32, 1.5].map((day) => refused({ paydays: [day] }))).toEqual([true, false, false, true, true])
})
test('SET-15 the month can start on days 1 to 28 only', () => {
  expect([1, 28, 29, 0].map((day) => refusal(() => chooseMonthStart(nov, { day })) !== null)).toEqual([false, false, true, true])
})

const mail = (input: Partial<EmailInput>, from = nov) => applyChanges(from, saveEmailAlerts(from, input)).profile
test('SET-11 the time of a mail can be typed', () => {
  expect(['07:05', '7.05', '0705', '705', '2045'].map((logAt) => mail({ logAt }).log_reminder_at)).toEqual(['07:05:00', '07:05:00', '07:05:00', '07:05:00', '20:45:00'])
  expect(['25:00', '24:00', '2500', '12:60', '12', ''].map((logAt) => refusal(() => mail({ logAt })))).toEqual(Array(6).fill('Use a time from 00:00 to 23:59.'))
})
test('SET-17 the language of mail is separate from the language of the website, and only what changed is saved', () => {
  const profile = mail({ language: 'th', every: 'weekly', loans: false })
  expect(profile).toEqual({ ...nov.profile, email_language: 'th', summary_every: 'weekly', email_loans: false })
  expect(saveEmailAlerts(nov, {})).toEqual([])
})
