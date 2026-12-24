'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { applyChanges } from '@/domain/apply-changes'
import { plan, type CommandInput, type CommandName } from '@/domain/commands'
import { todayInThailand } from '@/domain/dates'
import { msg, RuleError } from '@/domain/errors'
import type { Day, Ledger } from '@/domain/types'
import { I18nProvider } from '@/i18n/provider'
import { loadDictionary, type Dictionary } from '@/i18n/translate'
import { reloadLedger, runCommand } from './actions'

export type SiteUser = { email: string }
type Site = {
  mode: 'demo' | 'live'
  /** Put in front of every address, so the demo stays in the demo. */
  base: '' | '/demo'
  user: SiteUser
  ledger: Ledger
  today: Day
  /** Saves something. Throws a RuleError when it is refused, and then nothing has changed. */
  run: <N extends CommandName>(name: N, input: CommandInput<N>) => Promise<Ledger>
}
const Context = createContext<Site | null>(null)

export function useSite() {
  const site = useContext(Context)
  if (!site) throw new Error('useSite needs a SiteProvider')
  return site
}

type Props = Pick<Site, 'mode' | 'user' | 'today'> & {
  ledger: Ledger
  dictionary: Dictionary
  /** Told about every new version. The demo keeps it for a reload. */
  onChange?: (ledger: Ledger) => void
  children: ReactNode
}
const STALE_AFTER = 5 * 60_000

export function SiteProvider({ mode, user, today: firstDay, ledger: first, dictionary: firstWords, onChange, children }: Props) {
  const [{ ledger, dictionary }, setState] = useState({ ledger: first, dictionary: firstWords })
  const [today, setToday] = useState(firstDay)
  const latest = useRef(first)
  const language = ledger.profile.language
  const size = ledger.profile.ui_size

  const show = useCallback(async (next: Ledger) => {
    const words = next.profile.language === latest.current.profile.language ? null : await loadDictionary(next.profile.language)
    latest.current = next
    setState((state) => ({ ledger: next, dictionary: words ?? state.dictionary }))
    onChange?.(next)
  }, [onChange])

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dataset.size = size
  }, [language, size])

  // A tab that comes back after a while shows the right day, and what was saved on another device.
  useEffect(() => {
    let left = Date.now()
    const onVisible = () => {
      if (document.hidden) return void (left = Date.now())
      setToday(todayInThailand())
      if (mode === 'live' && Date.now() - left > STALE_AFTER) reloadLedger().then(show, () => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [mode, show])

  const run = useCallback<Site['run']>(async (name, input) => {
    const planned = plan(name, latest.current, input, today)
    if (mode === 'demo') {
      await show(applyChanges(latest.current, planned))
      return latest.current
    }
    const outcome = await runCommand(name, input).catch(() => {
      throw new RuleError(msg('Not saved. Check your connection and try again.'))
    })
    if (!outcome.ok) throw new RuleError(outcome.refusal.message, outcome.refusal.params, outcome.refusal.field)
    await show(applyChanges(latest.current, outcome.changes, outcome.rows))
    return latest.current
  }, [mode, show, today])

  const site = useMemo<Site>(() => ({ mode, base: mode === 'demo' ? '/demo' : '', user, ledger, today, run }), [mode, user, ledger, today, run])
  return (
    <I18nProvider language={language} dictionary={dictionary}>
      <Context value={site}>{children}</Context>
    </I18nProvider>
  )
}
