'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { STARTER_CATEGORIES } from '@/domain/starter-categories'
import { dateFormats, type DateFormats } from './format'
import { translator, type Dictionary, type Language, type Translate } from './translate'

type I18n = { language: Language; t: Translate; dates: DateFormats; /** Translates the names the site made itself, never a name the user typed. */ tName: (name: string) => string }

const SITE_NAMES = new Set([...STARTER_CATEGORIES.map((c) => c.name), 'Everyday', 'Cash', 'Balance adjustment', 'Credit card payment'])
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
export const useT = () => useI18n().t
