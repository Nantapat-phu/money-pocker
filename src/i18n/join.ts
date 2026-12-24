import type { Translate } from './translate'

/** a, b and c */
export const joinList = (t: Translate, items: string[]) => (items.length < 2 ? (items[0] ?? '') : t('{list} and {last}', { list: items.slice(0, -1).join(', '), last: items.at(-1)! }))
