import Link from 'next/link'
import { Brand } from '@/ui/brand'
import { EndDemo } from '../demo/demo-site'
import { Showcase } from './showcase'
import { showcase } from './showcase-data'
import './sign-in-page.css'

export function SignInPage({ next, problem }: { next: string; problem?: string }) {
  return (
    <div className="sign-in">
      <EndDemo />
      <header>
        <Link href="/" className="sign-in-brand" aria-label="Money Pocker"><Brand showName /></Link>
      </header>
      <Showcase data={showcase()} next={next} problem={problem} />
    </div>
  )
}
