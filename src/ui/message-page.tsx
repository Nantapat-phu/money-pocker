import type { ReactNode } from 'react'
import './message-page.css'

/** A whole page that says one thing, with Pocker beside it. */
export const MessagePage = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <main className="message-page">
    {/* eslint-disable-next-line @next/next/no-img-element -- an SVG has nothing to optimise */}
    <img src="/pocker/angry.svg" alt="" width={305} height={360} />
    <div>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="message-actions">{children}</div>
    </div>
  </main>
)
