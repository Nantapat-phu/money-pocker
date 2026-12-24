import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { saveProfile, type ProfileInput } from '@/domain/commands/profile'
import { november, refusal } from '../../../support/november'

const nov = november()
const form: ProfileInput = { name: 'Pocker', occupation: 'student', goal: '1,000', monthStart: 1, paydays: [1, 20] }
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
  expect([1, 28, 29, 0].map((monthStart) => refused({ monthStart }))).toEqual([false, false, true, true])
})
