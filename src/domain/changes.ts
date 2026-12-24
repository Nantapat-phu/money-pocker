import type { Satang, Table } from './types'

type Values = Record<string, unknown>

/** What a command wants saved. `apply_changes` in the database and `applyChanges` in the browser both read this. */
export type Change =
  /** `ref` names the new row's id, `refs` puts such an id in a column of these rows. */
  | { op: 'insert'; table: Table; rows: Values[]; ref?: string; refs?: Record<string, string> }
  /** `count` is how many rows must still look like `match`; fewer means somebody else changed them first. */
  | { op: 'update'; table: Table; match: Values; set: Values; count?: number }
  | { op: 'delete'; table: Table; match: Values; count?: number }
  /** Saves nothing. Stops everything when an account's balance is no longer the one an amount was worked out from. */
  | { op: 'check'; table: 'accounts'; match: { account_id: number; balance: Satang }; count: 1 }
