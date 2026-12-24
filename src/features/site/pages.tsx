import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { Section } from './sections'

/** The screen of each page, loaded when it is opened. A page without one is not in the menu yet. */
export const PAGES: Partial<Record<Section, ComponentType>> = {
  overview: dynamic(() => import('../dashboard/overview-page').then((m) => m.OverviewPage)),
  insights: dynamic(() => import('../dashboard/insights-page').then((m) => m.InsightsPage)),
  transactions: dynamic(() => import('../transactions/transactions-page').then((m) => m.TransactionsPage)),
  add: dynamic(() => import('../entries/add-page').then((m) => m.AddPage)),
  accounts: dynamic(() => import('../accounts/accounts-page').then((m) => m.AccountsPage)),
  goals: dynamic(() => import('../goals/goals-page').then((m) => m.GoalsPage)),
  upcoming: dynamic(() => import('../upcoming/upcoming-page').then((m) => m.UpcomingPage)),
  loans: dynamic(() => import('../loans/loans-page').then((m) => m.LoansPage)),
  import: dynamic(() => import('../import/import-page').then((m) => m.ImportPage)),
  profile: dynamic(() => import('../profile/profile-page').then((m) => m.ProfilePage)),
  settings: dynamic(() => import('../settings/settings-page').then((m) => m.SettingsPage)),
}
export const isReady = (section: Section) => section in PAGES
