import { expect, test } from 'vitest'
import { safeNext } from '@/features/auth/safe-next'

test('AUT-06 after signing in, the user can only be sent to a page of this site', () => {
  expect(safeNext('/goals')).toBe('/goals')
  expect(safeNext('/add?none=2026-11-22')).toBe('/add?none=2026-11-22')
  for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/goals@evil', '/goals?next=//evil.example', '/nothing', '/constructor', '', null])
    expect(safeNext(next)).toBe('/overview')
})
