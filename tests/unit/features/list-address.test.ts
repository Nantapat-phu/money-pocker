import { expect, test } from 'vitest'
import { ALL_ENTRIES } from '@/domain/ledger/entry-list'
import { readAddress, writeAddress } from '@/features/transactions/list-address'
import { ACCOUNT, CATEGORY, november, TODAY } from '../../support/november'

const read = (address: string, startDay = 1) => {
  const ledger = november()
  return readAddress(new URLSearchParams(address), { ...ledger, profile: { ...ledger.profile, month_start_day: startDay } }, TODAY)
}
const NOVEMBER = '2026-11-01'
const nothing = { month: NOVEMBER, filter: ALL_ENTRIES }

test('TXN-46 the address holds what is chosen, and reading it gives the same back', () => {
  const chosen = { month: NOVEMBER, filter: { ...ALL_ENTRIES, type: 'want' as const, categoryId: CATEGORY.Drinks, accountId: ACCOUNT.Cash, week: '2026-11-09' } }
  const address = writeAddress(chosen, NOVEMBER)
  expect(address).toBe(`?type=want&category=${CATEGORY.Drinks}&account=${ACCOUNT.Cash}&week=2026-11-09`)
  expect(read(address)).toEqual(chosen)
  expect(writeAddress(nothing, NOVEMBER)).toBe('')
  expect(writeAddress(nothing, '2026-12-01')).toBe('?month=2026-11-01')
})
test('TXN-46 a search is never in the address, because it can hold a name', () => {
  expect(writeAddress({ month: NOVEMBER, filter: { ...ALL_ENTRIES, search: 'Ploy' } }, NOVEMBER)).toBe('')
})
test('TXN-46 what does not exist is left out, and the rest is kept', () => {
  expect(read('type=nothing&category=999&account=x&week=2026-11-10&month=2027-01-01')).toEqual(nothing)
  // before the first entry, not the first of a month, and a week that is still to come
  for (const wrong of ['month=1999-01-01', 'month=2026-11-05', 'month=2026-13-01', 'week=2026-11-30']) expect(read(wrong), wrong).toEqual(nothing)
  expect(read('type=need&category=999').filter).toEqual({ ...ALL_ENTRIES, type: 'need' })
})
test('TXN-46 a month that starts on another day keeps its name', () => {
  for (const startDay of [1, 5, 25]) expect(read('month=2026-11-01', startDay).month, `day ${startDay}`).toBe(NOVEMBER)
})
