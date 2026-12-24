'use client'

import { ProblemPage } from '@/ui/problem-page'

export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return <ProblemPage retry={reset} />
}
