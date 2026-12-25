import type { Satang } from '../types'

export type Mood = 'angry' | 'normal' | 'rich'

/** How Pocker feels about the month. A balance below zero counts more than a goal that is reached. */
export function pockerMood({ total, saving, goal, hasEntries }: { total: Satang; saving: number; goal: Satang; /** Anything entered this month. */ hasEntries: boolean }): Mood {
  if (total < 0) return 'angry'
  if (!hasEntries) return 'normal'
  if (saving <= 0) return 'angry'
  return goal && saving >= goal ? 'rich' : 'normal'
}
