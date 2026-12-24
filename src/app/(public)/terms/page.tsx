import type { Metadata } from 'next'
import Link from 'next/link'
import { AboutPage } from '../about-page'

export const metadata: Metadata = { title: 'Terms of service' }

export default function TermsPage() {
  return (
    <AboutPage title="Terms of service" lead="Money Pocker is a free site for writing down what you spend and earn. By signing in you agree to what is on this page.">
      <h2>What the site does</h2>
      <p>It keeps what you log and works out totals, limits, due dates and a forecast from it. It is not a bank. It is not connected to one, and it never moves money.</p>
      <h2>Numbers are a help, not advice</h2>
      <p>Every number comes from what you typed, so a missing entry makes it wrong. A forecast is an estimate. Check your bank before you pay a bill or make a big decision. Nothing here is financial advice.</p>
      <h2>Who can use it</h2>
      <p>Anyone with a Google account of their own. If you are under 20, ask a parent or guardian first.</p>
      <h2>Your account</h2>
      <p>You sign in with your own Google account. Look after it: whoever can open it can open your entries here. Use the site for your own records, and only write about other people what you need, such as who owes you for lunch.</p>
      <h2>What you write is yours</h2>
      <p>The site only uses it to show it to you and to send the e-mails you turned on. What is kept, and who can reach it, is in <Link href="/privacy">What we store</Link>.</p>
      <h2>Please do not</h2>
      <p>Try to open somebody else&apos;s data, overload the site, or use it for anything against the law. An account that does can be closed.</p>
      <h2>Keep a copy of what matters</h2>
      <p>The site is a small project and comes as it is. It can be slow, closed for a while or lose something, and a reminder can be late or never arrive. Use Export now and then to keep your own copy. As far as the law allows, the person who runs the site is not responsible for losses that come from using it.</p>
      <h2>Leaving</h2>
      <p>You can delete your account at any time in Profile. Everything of yours is removed at once. If the site has to close, it will say so here first, so that you have time to export.</p>
      <h2>When something big changes</h2>
      <p>You will see a notice on the site at least 7 days before it counts.</p>
      <h2>Questions</h2>
      <p>Open Feedback in the profile menu. It goes to the person who runs the site.</p>
      <h2>Changes</h2>
      <p>If these terms change, this page changes too, and so does its date: 24 December 2026. Thai law applies.</p>
    </AboutPage>
  )
}
