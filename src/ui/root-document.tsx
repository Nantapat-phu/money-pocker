import type { ReactNode } from 'react'
import { fonts } from '@/app/fonts'
import type { Language } from '@/i18n/translate'
import '@/styles/globals.css'

export const RootDocument = ({ language = 'en', size = 'small', children }: { language?: Language; size?: 'small' | 'large'; children: ReactNode }) => (
  <html lang={language} data-size={size} className={fonts}>
    <body>{children}</body>
  </html>
)
