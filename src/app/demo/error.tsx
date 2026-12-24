'use client'

import { ProblemPage } from '@/ui/problem-page'

export default function PageError({ retry }: { error: Error; retry: () => void }) {
  return <ProblemPage retry={retry} />
}
