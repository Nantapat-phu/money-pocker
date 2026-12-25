import type { Category, Ledger } from '../types'

/** Everything that points at a category, and has to go somewhere when it is deleted. */
export const USES_CATEGORY = ['transactions', 'quick_items', 'subscriptions', 'installments', 'bills'] as const

export const isUsed = (ledger: Ledger, category: number) => USES_CATEGORY.some((table) => ledger[table].some((row) => row.category_id === category))
export const visibleOf = (categories: Category[], kind: Category['kind']) => categories.filter((c) => c.kind === kind && !c.is_hidden)
