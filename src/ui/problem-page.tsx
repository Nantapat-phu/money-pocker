'use client'

import { MessagePage } from './message-page'

/** Shown in place of a page that broke. It never shows the error itself. */
export const ProblemPage = ({ retry }: { retry: () => void }) => (
  <MessagePage title="Something went wrong." text="It is our mistake, not yours. What you saved before is still there.">
    <button type="button" className="button is-primary" onClick={retry}>Try again</button>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load, because this page is broken */}
    <a className="button" href="/">Go to the first page</a>
  </MessagePage>
)
