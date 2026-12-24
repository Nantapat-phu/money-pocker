import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { FreshOnBack } from '@/features/auth/fresh-on-back'
import { EndDemo } from '@/features/demo/demo-site'
import { Shell } from '@/features/site/shell'
import { SiteProvider } from '@/features/site/site-provider'
import { loadDictionary } from '@/i18n/translate'
import { serverToday } from '@/lib/today'
import { currentUser, loadLedger } from '@/lib/user-ledger'
import { RootDocument } from '@/ui/root-document'

export { metadata, viewport } from '../metadata'

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/')
  const ledger = await loadLedger()
  if (!ledger) redirect('/auth/gone')
  const { language, ui_size } = ledger.profile
  return (
    <RootDocument language={language} size={ui_size}>
      <FreshOnBack />
      <EndDemo />
      <SiteProvider mode="live" user={{ email: user.email }} ledger={ledger} today={serverToday()} dictionary={await loadDictionary(language)}>
        <Shell>{children}</Shell>
      </SiteProvider>
    </RootDocument>
  )
}
