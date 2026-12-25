import type { ReactNode } from 'react'
import { I18nProvider } from '@/i18n/provider'
import { RootDocument } from '@/ui/page/root-document'

export { metadata, viewport } from '../metadata'

/** Signed-out pages are in English. The language is a choice in Settings only. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument>
      <I18nProvider language="en" dictionary={{}}>
        {children}
      </I18nProvider>
    </RootDocument>
  )
}
