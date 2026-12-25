import Link from 'next/link'
import { serverToday } from '@/lib/today'
import { Brand } from '@/ui/page/brand'
import { EndDemo } from '../demo/demo-site'
import { NoticeBar } from '../notices/notice-bar'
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
      <NoticeBar today={serverToday()} />
      <Showcase data={showcase()} next={next} problem={problem} />
    </div>
  )
}
