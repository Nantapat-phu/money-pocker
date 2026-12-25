'use client'

import { ProblemPage } from '@/ui/page/problem-page'
import { RootDocument } from '@/ui/page/root-document'

export default function GlobalError({ retry }: { error: Error; retry: () => void }) {
  return <RootDocument><ProblemPage retry={retry} /></RootDocument>
}
