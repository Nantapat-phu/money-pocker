import { isUsed, USES_CATEGORY, visibleOf } from '../ledger/categories'
import type { Change } from '../changes'
import { msg, refuseIf } from '../errors'
import { limitIn, setLimit } from '../insights/limits'
import { periodOf } from '../periods'
import type { Category, Day, Ledger, Satang } from '../types'
import { edit, find, GONE, insert, remove } from './find'
import { read } from './read'

/** `kind` is want, need or income: a spending category is always one of the first two. */
export type CategoryInput = { name: string; emoji: string; description: string; kind: string; limit: string }

function categoryIn(ledger: Ledger, input: CategoryInput, except?: number) {
  const form = read(input)
  const name = form.text('name', 40, msg('Enter a name.'))
  const chosen = form.oneOf('kind', ['want', 'need', 'income'])
  const kind = chosen === 'income' ? 'income' : 'expense'
  const isTaken = ledger.categories.some((c) => c.id !== except && c.kind === kind && c.name.toLowerCase() === name.toLowerCase())
  refuseIf(isTaken, msg('You already have a category with this name.'), {}, 'name')
  return {
    values: { name, emoji: form.text('emoji', 8), description: form.optionalText('description', 90), kind, necessity: chosen === 'income' ? null : chosen },
    limit: kind === 'expense' && String(input.limit ?? '').trim() ? form.amount('limit', { allowZero: true }) : null,
  }
}
const thisMonth = (ledger: Ledger, today: Day) => periodOf(today, ledger.profile.month_start_day).month

export function addCategory(ledger: Ledger, input: CategoryInput, today: Day): Change[] {
  const { values, limit } = categoryIn(ledger, input)
  return [
    { ...insert('categories', values), ref: 'category' } as Change,
    ...(limit ? [{ op: 'insert', table: 'spending_limits', rows: [{ from_month: thisMonth(ledger, today), amount: limit }], refs: { category_id: 'category' } } satisfies Change] : []),
  ]
}

export function editCategory(ledger: Ledger, input: CategoryInput & { opened: Category; /** What it was when the form opened. */ openedLimit: Satang | null }, today: Day): Change[] {
  const { id, kind } = find(ledger, 'categories', input.opened?.id)
  const month = thisMonth(ledger, today)
  const { values: { kind: chosen, ...values }, limit } = categoryIn(ledger, input, id) // prettier-ignore
  refuseIf(chosen !== kind, msg('Income cannot become spending, or the other way round.'), {}, 'kind')
  const isNewLimit = kind === 'expense' && (limit || null) !== (input.openedLimit || null)
  refuseIf(isNewLimit && limitIn(ledger.spending_limits, id, month) !== (input.openedLimit || null), GONE)
  return [edit('categories', input.opened, values), ...(isNewLimit ? setLimit(ledger, id, limit, month) : [])]
}

const LAST_ONE = {
  expense: msg('This is your last category for spending. Add another one first.'),
  income: msg('This is your last category for income. Add another one first.'),
}
const keepOne = (ledger: Ledger, { id, kind }: Category) => refuseIf(!visibleOf(ledger.categories, kind).some((c) => c.id !== id), LAST_ONE[kind])

/** A hidden category is not offered in forms any more. Past entries keep it. */
export function hideCategory(ledger: Ledger, input: { id: number; hide: boolean }): Change[] {
  const category = find(ledger, 'categories', input.id)
  if (input.hide) keepOne(ledger, category)
  return [edit('categories', category, { is_hidden: read(input).flag('hide') })]
}

export function deleteCategory(ledger: Ledger, input: { id: number; moveTo: number | null }): Change[] {
  const category = find(ledger, 'categories', input.id)
  keepOne(ledger, category)
  const moveTo = read(input).optionalId('moveTo')
  if (moveTo === null) {
    refuseIf(isUsed(ledger, category.id), msg('Choose the category its entries move to.'), {}, 'moveTo')
    return [remove('categories', category.id)]
  }
  const home = find(ledger, 'categories', moveTo)
  refuseIf(home.id === category.id || home.kind !== category.kind, msg('Choose another category of the same kind.'), {}, 'moveTo')
  return [
    ...USES_CATEGORY.map((table): Change => ({ op: 'update', table, match: { category_id: category.id }, set: { category_id: home.id } })),
    remove('categories', category.id),
  ]
}
