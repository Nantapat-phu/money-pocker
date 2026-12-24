'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { STARTER_CATEGORIES } from '@/domain/starter-categories'
import { dateFormats, type DateFormats } from './format'
import { translator, type Dictionary, type Language, type Translate } from './translate'

type I18n = { language: Language; t: Translate; dates: DateFormats; /** Translates what the site wrote itself, such as starter names, never what the user typed. */ tName: (name: string) => string }

const SITE_NAMES = new Set([...STARTER_CATEGORIES.flatMap((c) => [c.name, c.description]), 'Everyday', 'Cash', 'Balance adjustment', 'Credit card payment'])
const Context = createContext<I18n | null>(null)

export function I18nProvider({ language, dictionary, children }: { language: Language; dictionary: Dictionary; children: ReactNode }) {
  const value = useMemo(() => {
    const t = translator(dictionary)
    return { language, t, dates: dateFormats(language), tName: (name: string) => (SITE_NAMES.has(name) ? t(name) : name) }
  }, [language, dictionary])
  return <Context value={value}>{children}</Context>
}

export function useI18n() {
  const value = useContext(Context)
  if (!value) throw new Error('useI18n needs an I18nProvider')
  return value
}
/** A box that starts with a name of the site's own. In Thai it shows the Thai name, and left as it is it stays the site's name. */
export function useNameBox(name: string) {
  const { tName } = useI18n()
  const shown = tName(name)
  const [text, setText] = useState(shown)
  return { text, setText, value: text.trim() === shown ? name : text }
}
export const useT = () => useI18n().t
