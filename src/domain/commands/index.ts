import type { Change } from '../changes'
import type { Day, Ledger } from '../types'
import * as accounts from './accounts'
import * as categories from './categories'
import * as entries from './entries'
import * as goals from './goals'
import * as loans from './loans'
import * as profile from './profile'

/**
 * Everything a user can do. A command reads the ledger and a form, and answers with what to save, or throws a RuleError.
 * The browser runs it first for a quick answer. The server runs it again on fresh data before it saves.
 */
export const COMMANDS = { ...accounts, ...categories, ...entries, ...goals, ...loans, ...profile }

export type CommandName = keyof typeof COMMANDS
export type CommandInput<N extends CommandName> = Parameters<(typeof COMMANDS)[N]>[1]

export const isCommand = (name: string): name is CommandName => Object.hasOwn(COMMANDS, name)
export const plan = (name: CommandName, ledger: Ledger, input: object, today: Day): Change[] =>
  (COMMANDS[name] as (ledger: Ledger, input: object, today: Day) => Change[])(ledger, input, today)
