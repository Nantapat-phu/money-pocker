import type { ReactNode } from 'react'
import { DemoSite } from '@/features/demo/demo-site'
import { Shell } from '@/features/site/shell'
import { RootDocument } from '@/ui/page/root-document'

export { metadata, viewport } from '../metadata'

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument>
      <DemoSite>
        <Shell>{children}</Shell>
      </DemoSite>
    </RootDocument>
  )
}
