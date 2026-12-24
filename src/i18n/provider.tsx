'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Dictionary, Language } from './translate'
import { wordsIn, type Words } from './words'

const Context = createContext<Words | null>(null)

export function I18nProvider({ language, dictionary, children }: { language: Language; dictionary: Dictionary; children: ReactNode }) {
  const value = useMemo(() => wordsIn(language, dictionary), [language, dictionary])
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
