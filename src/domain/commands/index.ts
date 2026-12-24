import type { Change } from '../changes'
import type { Day, Ledger } from '../types'
import * as accounts from './accounts'
import * as alerts from './alerts'
import * as bills from './bills'
import * as categories from './categories'
import * as entries from './entries'
import * as goals from './goals'
import * as imports from './imports'
import * as installments from './installments'
import * as loans from './loans'
import * as profile from './profile'
import * as subscriptions from './subscriptions'

/**
 * Everything a user can do. A command reads the ledger and a form, and answers with what to save, or throws a RuleError.
 * The browser runs it first for a quick answer. The server runs it again on fresh data before it saves.
 */
export const COMMANDS = { ...accounts, ...alerts, ...bills, ...categories, ...entries, ...goals, ...imports, ...installments, ...loans, ...profile, ...subscriptions }

export type CommandName = keyof typeof COMMANDS
export type CommandInput<N extends CommandName> = Parameters<(typeof COMMANDS)[N]>[1]

export const isCommand = (name: string): name is CommandName => Object.hasOwn(COMMANDS, name)
export const plan = (name: CommandName, ledger: Ledger, input: object, today: Day): Change[] =>
  (COMMANDS[name] as (ledger: Ledger, input: object, today: Day) => Change[])(ledger, input, today)
