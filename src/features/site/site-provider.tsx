'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { applyChanges } from '@/domain/apply-changes'
import { plan, type CommandInput, type CommandName } from '@/domain/commands'
import { todayInThailand } from '@/domain/dates'
import { msg, RuleError } from '@/domain/errors'
import type { Day, Ledger } from '@/domain/types'
import { I18nProvider } from '@/i18n/provider'
import { loadDictionary, type Dictionary } from '@/i18n/translate'
import { changePhoto } from '../profile/actions'
import { reloadLedger, runCommand } from './actions'

export type SiteUser = { email: string }
type Site = {
  mode: 'demo' | 'live'
  /** Put in front of every address, so the demo stays in the demo. */
  base: '' | '/demo'
  user: SiteUser
  ledger: Ledger
  today: Day
  /** Changes the photo, given as a data address, or removes it. */
  setPhoto: (photo: string | null) => Promise<void>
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
  const [ledger, setLedger] = useState(first)
  const [words, setWords] = useState({ language: first.profile.language, dictionary: firstWords })
  const [today, setToday] = useState(firstDay)
  const latest = useRef(first)
  const language = ledger.profile.language
  const size = ledger.profile.ui_size

  const show = useCallback((next: Ledger) => {
    latest.current = next
    setLedger(next)
    // a tab that stays open past midnight
    setToday(todayInThailand())
    onChange?.(next)
  }, [onChange])

  // The page changes language when its words are here. If they cannot be loaded it stays as it is.
  useEffect(() => {
    let isWanted = true
    loadDictionary(language).then((dictionary) => isWanted && setWords((w) => (w.language === language ? w : { language, dictionary })), () => {})
    return () => void (isWanted = false)
  }, [language])
  useEffect(() => {
    document.documentElement.lang = words.language
    document.documentElement.dataset.size = size
  }, [words.language, size])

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
      show(applyChanges(latest.current, planned))
      return latest.current
    }
    const outcome = await runCommand(name, input).catch(async () => {
      // it can be saved all the same, when only the answer was lost
      reloadLedger().then(show, () => {})
      throw new RuleError(msg('Not saved. Check your connection and try again.'))
    })
    if (!outcome.ok) {
      // it was fine with what this tab knows, so there is something newer to see
      await reloadLedger().then(show, () => {})
      throw new RuleError(outcome.refusal.message, outcome.refusal.params, outcome.refusal.field)
    }
    show(applyChanges(latest.current, outcome.changes, outcome.rows))
    // the server worked with newer data than this tab, so there is more to see than these changes
    if (JSON.stringify(outcome.changes) !== JSON.stringify(planned)) await reloadLedger().then(show, () => {})
    return latest.current
  }, [mode, show, today])

  const setPhoto = useCallback<Site['setPhoto']>(async (photo) => {
    const photo_path = mode === 'demo' ? photo : await changePhoto(photo)
    show({ ...latest.current, profile: { ...latest.current.profile, photo_path } })
  }, [mode, show])

  const site = useMemo<Site>(() => ({ mode, base: mode === 'demo' ? '/demo' : '', user, ledger, today, run, setPhoto }), [mode, user, ledger, today, run, setPhoto])
  return (
    <I18nProvider {...words}>
      <Context value={site}>{children}</Context>
    </I18nProvider>
  )
}
