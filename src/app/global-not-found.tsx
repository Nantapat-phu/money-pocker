import type { Metadata } from 'next'
import Link from 'next/link'
import { MessagePage } from '@/ui/page/message-page'
import { RootDocument } from '@/ui/page/root-document'

export const metadata: Metadata = { title: 'Page not found | Money Pocker', icons: '/logo.svg' }

export default function NotFound() {
  return (
    <RootDocument>
      <MessagePage title="This page is not here." text="The address may be mistyped, or the page has moved. Your entries are safe.">
        <Link className="button is-primary" href="/">Go to the first page</Link>
      </MessagePage>
    </RootDocument>
  )
}
