import { AuthRetryableFetchError, AuthSessionMissingError } from '@supabase/supabase-js'
import { NextRequest } from 'next/server'
import { expect, test, vi } from 'vitest'
import { proxy } from '@/proxy'

const getClaims = vi.hoisted(() => vi.fn())
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth: { getClaims } }) }))
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'any')

test('AUT-27 no answer from the sign-in service is not the same as signed out', async () => {
  const open = () => proxy(new NextRequest('https://money-pocker.example/goals'))
  getClaims.mockResolvedValue({ data: null, error: new AuthRetryableFetchError('fetch failed', 0) })
  const answer = await open()
  expect([answer.status, answer.headers.get('location')]).toEqual([503, null])
  expect(await answer.text()).toContain('You are still signed in.')
  getClaims.mockResolvedValue({ data: null, error: new AuthSessionMissingError() })
  expect((await open()).headers.get('location')).toBe('https://money-pocker.example/?next=%2Fgoals')
})
