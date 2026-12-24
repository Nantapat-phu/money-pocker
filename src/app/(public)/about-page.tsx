import Link from 'next/link'
import type { ReactNode } from 'react'
import { Brand } from '@/ui/brand'
import './about-page.css'

/** The frame of the pages about the site itself, which anyone can read. */
export function AboutPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <main className="about">
      <Link href="/" className="about-brand" aria-label="Money Pocker"><Brand showName /></Link>
      <h1>{title}</h1>
      <p className="about-lead">{lead}</p>
      {children}
      <p className="about-back"><Link className="button" href="/">Back to Sign in</Link></p>
    </main>
  )
}
