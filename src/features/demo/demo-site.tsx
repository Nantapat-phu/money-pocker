'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { todayInThailand } from '@/domain/dates'
import type { Day, Ledger } from '@/domain/types'
import { loadDictionary, type Dictionary } from '@/i18n/translate'
import { SiteProvider } from '../site/site-provider'
import { forgetDemo, readDemo, writeDemo } from './demo-storage'
import { sampleLedger } from './sample-ledger'

const USER = { id: 'demo', email: 'pocker@example.com' }

/** The whole site on made-up data. It runs in the browser only: nothing is sent and nothing is kept after the tab closes. */
export function DemoSite({ children }: { children: ReactNode }) {
  const [start, setStart] = useState<{ today: Day; ledger: Ledger; dictionary: Dictionary } | null>(null)
  useEffect(() => {
    const today = todayInThailand()
    const ledger = readDemo(today) ?? sampleLedger(today)
    loadDictionary(ledger.profile.language).then((dictionary) => setStart({ today, ledger, dictionary }))
  }, [])
  const keep = useCallback((ledger: Ledger) => writeDemo(todayInThailand(), ledger), [])
  if (!start) return null
  return <SiteProvider mode="demo" user={USER} {...start} onChange={keep}>{children}</SiteProvider>
}

/** Opening Sign in, or signing in from the demo, ends the demo, so the next one starts from the sample again. */
export function EndDemo() {
  useEffect(forgetDemo, [])
  return null
}
