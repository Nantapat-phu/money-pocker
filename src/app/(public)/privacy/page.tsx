import type { Metadata } from 'next'
import Link from 'next/link'
import { Brand } from '@/ui/brand'
import './privacy.css'

export const metadata: Metadata = { title: 'What we store' }

const KEPT = [
  ['Your Google name, e-mail address and photo', 'To sign you in, to greet you by name and to send the e-mails you turned on.'],
  ['What you log', 'Entries, accounts, balances, categories, goals, subscriptions, installments and loans. The site works out every number from them.'],
  ['The last 4 digits of a card', 'To tell your cards apart. There is no field for a full card number, an expiry date or a CVV.'],
  ['A profile photo, if you add one', 'It is made smaller on your device, which also removes the place it was taken.'],
  ['Feedback you send', 'To fix what is wrong. You choose whether we may answer by e-mail.'],
] as const

export default function PrivacyPage() {
  return (
    <main className="privacy">
      <Link href="/" className="privacy-brand" aria-label="Money Pocker"><Brand showName /></Link>
      <h1>What we store</h1>
      <p className="privacy-lead">Only what the site needs to show you your own money. We never ask for bank passwords, and no bank is connected.</p>
      <dl>
        {KEPT.map(([what, why]) => (
          <div key={what}><dt>{what}</dt><dd>{why}</dd></div>
        ))}
      </dl>
      <h2>Who can read it</h2>
      <p>Only you. The database checks the owner of every row, so another user cannot open yours even by asking for it directly. The person who runs the site can reach the database to keep it working, and does not sell or share what is in it.</p>
      <h2>Where it is</h2>
      <p>In a database in Singapore. Your forecast is worked out by the site&apos;s own code. Nothing is sent to an outside AI service, and there are no ads or trackers.</p>
      <h2>How to delete it</h2>
      <p>Open Settings and choose Delete my account. Your profile, photo, accounts and every entry are removed at once and cannot be brought back. You can download a copy first.</p>
      <h2>The demo</h2>
      <p>Watch demo uses made-up data in your own browser. Nothing you do there is sent or kept.</p>
      <p className="privacy-back"><Link className="button" href="/">Back to Sign in</Link></p>
    </main>
  )
}
