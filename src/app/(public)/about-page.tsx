import Link from 'next/link'
import type { ReactNode } from 'react'
import { BackLink } from '@/ui/back-link'
import { Brand } from '@/ui/brand'
import { Footer } from '@/ui/footer'
import './about-page.css'

/** The frame of the pages about the site itself, which anyone can read. */
export function AboutPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <div className="about">
      <Link href="/" className="about-brand" aria-label="Money Pocker"><Brand showName /></Link>
      <main>
        <h1>{title}</h1>
        <p className="about-lead">{lead}</p>
        {children}
        <p className="about-back"><BackLink otherwise="/">Back</BackLink></p>
      </main>
      <Footer />
    </div>
  )
}
