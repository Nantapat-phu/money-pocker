import { msg } from '@/domain/errors'
import type { IconName } from '@/ui/icon'

/** Every page of the site, by its address. The demo uses the same ones under /demo. */
export const SECTIONS = {
  overview: { title: msg('Overview'), nav: true, icon: 'home' },
  insights: { title: msg('Insights'), nav: true },
  transactions: { title: msg('Transactions'), nav: true, icon: 'list' },
  accounts: { title: msg('Accounts'), nav: true },
  goals: { title: msg('Goals'), nav: true, icon: 'target' },
  upcoming: { title: msg('Upcoming'), nav: true },
  loans: { title: msg('Borrow and lend'), nav: true },
  add: { title: msg('Add transaction') },
  import: { title: msg('Import data') },
  profile: { title: msg('Profile') },
  settings: { title: msg('Settings') },
} satisfies Record<string, { title: string; nav?: boolean; icon?: IconName }>

export type Section = keyof typeof SECTIONS
export const isSection = (name: string): name is Section => Object.hasOwn(SECTIONS, name)
