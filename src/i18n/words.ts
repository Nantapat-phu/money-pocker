import { STARTER_CATEGORIES } from '@/domain/ledger/starter-categories'
import { dateFormats, type DateFormats } from './format'
import { translator, type Dictionary, type Language, type Translate } from './translate'

export type Words = {
  language: Language
  t: Translate
  dates: DateFormats
  /** Translates what the site wrote itself, such as starter names, never what the user typed. */
  tName: (name: string) => string
  /** The other way: a starter name typed in Thai is the starter name. */
  nameOf: (text: string) => string
}
const SITE_NAMES = new Set([...STARTER_CATEGORIES.flatMap((c) => [c.name, c.description]), 'Everyday', 'Cash', 'Transfer', 'Balance adjustment', 'Credit card payment'])

/** Everything that is needed to write in one language. */
export function wordsIn(language: Language, dictionary: Dictionary): Words {
  const t = translator(dictionary)
  return {
    language, t,
    dates: dateFormats(language),
    tName: (name) => (SITE_NAMES.has(name) ? t(name) : name),
    nameOf: (text) => [...SITE_NAMES].find((name) => t(name).toLowerCase() === text.trim().toLowerCase()) ?? text,
  } // prettier-ignore
}
