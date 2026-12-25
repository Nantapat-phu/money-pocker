import type { Metadata } from 'next'
import Link from 'next/link'
import { AboutPage } from '../about-page'

export const metadata: Metadata = { title: 'What we store' }

const KEPT = [
  ['Your Google name, e-mail address and photo', 'To sign you in, to greet you by name and to send the e-mails that are on in Settings.'],
  ['What you log', 'Entries, accounts, balances, categories, goals, subscriptions, installments and loans. The site works out every number from them.'],
  ['The last 4 digits of a card', 'To tell your cards apart. There is no field for a full card number, an expiry date or a CVV.'],
  ['A profile photo, if you add one', 'It is made smaller on your device, which also removes the place it was taken.'],
  ['Feedback you send', 'To fix what is wrong. The name of the page, your screen size and your browser come with it, never your money data. It is kept with the rest and e-mailed to the person who runs the site, without your name or address.'],
] as const

export default function PrivacyPage() {
  return (
    <AboutPage title="What we store" lead="Only what the site needs to show you your own money. We never ask for bank passwords, and no bank is connected.">
      <dl>
        {KEPT.map(([what, why]) => (
          <div key={what}><dt>{what}</dt><dd>{why}</dd></div>
        ))}
      </dl>
      <h2>Who can read it</h2>
      <p>Only you. The database checks the owner of every row, so another user cannot open yours even by asking for it directly. The person who runs the site can reach the database to keep it working, and does not sell or share what is in it.</p>
      <h2>Where it is</h2>
      <p>In a database in Singapore. Your forecast is worked out by the site&apos;s own code. Nothing is sent to an outside AI service, and there are no ads or trackers.</p>
      <h2>The e-mails</h2>
      <p>Reminders, summaries and alerts come from the Gmail account of the site, to the address you sign in with. They hold the amounts they are about. In Settings you choose which ones you want, or none. A backup file comes only after you turn it on.</p>
      <h2>How to delete it</h2>
      <p>Open Profile and choose Delete account. Your profile, photo, accounts and every entry are removed at once and cannot be brought back. You can download a copy first. Feedback that was e-mailed before stays in the mailbox of the site.</p>
      <h2>The demo</h2>
      <p>Watch demo uses made-up data in your own browser. Nothing you do there is sent or kept. Only a message you send with Feedback reaches us, with the same details as above and without your name.</p>
      <h2>The rules</h2>
      <p>What you can expect from the site, and what it expects from you, is in the <Link href="/terms">Terms of service</Link>.</p>
    </AboutPage>
  )
}
