import { expect, test } from 'vitest'
import { safeNext } from '@/features/auth/safe-next'

test('AUT-06 after signing in, the user can only be sent to a page of this site', () => {
  expect(safeNext('/goals')).toBe('/goals')
  expect(safeNext('/add?none=2026-11-22')).toBe('/add?none=2026-11-22')
  expect(safeNext('/transactions?type=expense&account=2&month=2026-11-01')).toBe('/transactions?type=expense&account=2&month=2026-11-01')
  // a question that looks odd is left out, the page is still right
  for (const next of ['/goals?next=//evil.example', '/goals?a=<script>', '/goals?', '/goals#x']) expect(safeNext(next)).toBe('/goals')
  for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/goals@evil', '/nothing', '/constructor', '', null])
    expect(safeNext(next)).toBe('/overview')
})
