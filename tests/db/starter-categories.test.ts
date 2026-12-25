import { afterAll, expect, test } from 'vitest'
import { STARTER_CATEGORIES } from '@/domain/ledger/starter-categories'
import { closePool, load, newUser } from './client'

afterAll(closePool)

test('a new user gets the same starter categories as the demo', async () => {
  const { categories } = await load(await newUser())
  const pick = (c: Record<string, unknown>) => [c.name, c.emoji, c.description, c.kind, c.necessity]
  expect(categories.map(pick)).toEqual(STARTER_CATEGORIES.map(pick))
})
