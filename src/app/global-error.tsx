'use client'

import { ProblemPage } from '@/ui/problem-page'
import { RootDocument } from '@/ui/root-document'

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <RootDocument><ProblemPage retry={reset} /></RootDocument>
}
