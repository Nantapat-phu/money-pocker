import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: { default: 'Money Pocker', template: '%s | Money Pocker' },
  description: 'Log what you spend, see where it goes and know early how the month will end.',
  icons: '/logo.svg',
}
export const viewport: Viewport = { themeColor: '#f6f6f6', viewportFit: 'cover' }
