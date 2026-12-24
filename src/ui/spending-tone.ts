import type { Satang } from '@/domain/types'

/** The colour of a day in a calendar. The more was spent, the stronger. */
export function spendingTone(amount: Satang): { background: string; color: string } {
  if (amount >= 1_000_00) return { background: '#c2461f', color: '#ffffff' }
  if (amount >= 400_00) return { background: '#e0623a', color: '#1e1e17' }
  if (amount >= 200_00) return { background: '#f6c9b8', color: '#1e1e17' }
  return { background: '#fce9e1', color: '#1e1e17' }
}
