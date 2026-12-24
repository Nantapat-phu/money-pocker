'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { STARTER_CATEGORIES } from '@/domain/starter-categories'
import { dateFormats, type DateFormats } from './format'
import { translator, type Dictionary, type Language, type Translate } from './translate'

type I18n = { language: Language; t: Translate; dates: DateFormats; /** Translates what the site wrote itself, such as starter names, never what the user typed. */ tName: (name: string) => string; /** The other way: a starter name typed in Thai is the starter name. */ nameOf: (text: string) => string }

const SITE_NAMES = new Set([...STARTER_CATEGORIES.flatMap((c) => [c.name, c.description]), 'Everyday', 'Cash', 'Transfer', 'Balance adjustment', 'Credit card payment'])
const Context = createContext<I18n | null>(null)

export function I18nProvider({ language, dictionary, children }: { language: Language; dictionary: Dictionary; children: ReactNode }) {
  const value = useMemo(() => {
    const t = translator(dictionary)
    const nameOf = (text: string) => [...SITE_NAMES].find((name) => t(name).toLowerCase() === text.trim().toLowerCase()) ?? text
    return { language, t, dates: dateFormats(language), tName: (name: string) => (SITE_NAMES.has(name) ? t(name) : name), nameOf }
  }, [language, dictionary])
  return <Context value={value}>{children}</Context>
}

export function useI18n() {
  const value = useContext(Context)
  if (!value) throw new Error('useI18n needs an I18nProvider')
  return value
}
/** A box for a name that can be the site's own. It shows it in the language of the page, and `value` is what to save. */
export function useNameBox(name: string) {
  const { tName, nameOf } = useI18n()
  const [typed, setText] = useState<string | null>(null)
  const text = typed ?? tName(name)
  return { text, setText, value: text === tName(name) ? name : nameOf(text) }
}
export const useT = () => useI18n().t
