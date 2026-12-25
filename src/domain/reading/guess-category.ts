import categoryWords from './category-words.json'
import lineWords from './line-words.json'
import type { Category, Ledger } from '../types'

/** Knows names that are in no list. It answers with the name of a starter category. */
export type NameModel = (name: string) => { category: string; sureness: number } | null
/** `length` says how much of the name it is based on. `isOwn` is true when it comes from the user's own entries. */
export type Guess = { categoryId: number; isOwn: boolean; length: number }

const SURE_ENOUGH = 0.45 // the same as in ml/train_name_model.py
const GIVING = 'Family and giving'
const LATIN = /^[\x00-\x7f]+$/
const thaiWords = new Intl.Segmenter('th', { granularity: 'word' })

const clean = (name: string) => name.trim().toLowerCase()
const hasOneOf = (name: string, words: string[]) => words.some((word) => name.includes(word))

/** Where the word starts, or -1. Whole words only: "tea" is in "teas" but not in "teapot". Thai has no spaces, so short words are looked up in the split text. */
export function placeOf(word: string, name: string): number {
  if (LATIN.test(word)) {
    for (let at = name.indexOf(word); at >= 0; at = name.indexOf(word, at + 1))
      if (!/[a-z0-9]/.test(name[at - 1] ?? ' ') && /^(?:e?s)?(?:$|[^a-z0-9])/.test(name.slice(at + word.length))) return at
    return -1
  }
  return word.length > 3 || name === word || [...thaiWords.segment(name)].some((part) => part.segment === word) ? name.indexOf(word) : -1
}
const hasWord = (name: string, word: string) => placeOf(word, name) >= 0

/** Every name logged before, with the category it had the last time. */
function pastNames({ transactions }: Ledger, usable: Map<number, Category>) {
  const past = new Map<string, { categoryId: number; day: string; id: number }>()
  for (const { name, category_id, happened_on, id } of transactions) {
    if (category_id === null || !usable.has(category_id)) continue
    const last = past.get(clean(name))
    if (!last || happened_on > last.day || (happened_on === last.day && id > last.id)) past.set(clean(name), { categoryId: category_id, day: happened_on, id })
  }
  return past
}

/** Finds the category a name most likely belongs to, or null when that is not clear. A category that is hidden is never chosen. */
export function guesser(ledger: Ledger, kind: Category['kind'], model?: NameModel): (typed: string) => Guess | null {
  const usable = new Map(ledger.categories.filter((c) => c.kind === kind && !c.is_hidden).map((c) => [c.id, c]))
  const byName = new Map([...usable.values()].map((c) => [c.name, c.id]))

  const past = pastNames(ledger, usable)

  return (typed) => {
    const name = clean(typed)
    if (name.length < 2) return null
    const same = past.get(name)
    if (same) return { categoryId: same.categoryId, isOwn: true, length: name.length }

    if (kind === 'expense') {
      if (hasOneOf(name, lineWords.giving) && byName.has(GIVING)) return { categoryId: byName.get(GIVING)!, isOwn: false, length: name.length }
      if (hasOneOf(name, lineWords.movesMoney)) return null
    }

    let best: Guess | null = null
    const offer = (word: string, categoryId: number, isOwn: boolean) => {
      if (word.length > (best?.length ?? 1) && hasWord(name, word)) best = { categoryId, isOwn, length: word.length }
    }
    for (const [word, { categoryId }] of past) offer(word, categoryId, true)
    for (const [category, words] of Object.entries(categoryWords)) if (byName.has(category)) words.forEach((word) => offer(word, byName.get(category)!, false))
    if (best || kind === 'income' || hasOneOf(name, lineWords.unclear)) return best

    const answer = model?.(name)
    return answer && answer.sureness >= SURE_ENOUGH && byName.has(answer.category) ? { categoryId: byName.get(answer.category)!, isOwn: false, length: 0 } : null
  }
}
/** The same for one name. */
export const guessCategory = (ledger: Ledger, name: string, kind: Category['kind'], model?: NameModel) => guesser(ledger, kind, model)(name)
