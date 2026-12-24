import { fill, type Params } from '@/domain/errors'

export type Language = 'en' | 'th'
/** Thai by its English sentence. A sentence without a translation stays English. */
export type Dictionary = Record<string, string>
export type Translate = (text: string, params?: Params) => string

export const translator =
  (dictionary: Dictionary): Translate =>
  (text, params) =>
    fill(dictionary[text] ?? text, params)

export const loadDictionary = async (language: Language): Promise<Dictionary> => (language === 'th' ? (await import('./th')).th : {})
