'use client'

import { ProblemPage } from '@/ui/problem-page'
import { RootDocument } from '@/ui/root-document'

export default function GlobalError({ retry }: { error: Error; retry: () => void }) {
  return <RootDocument><ProblemPage retry={retry} /></RootDocument>
}
