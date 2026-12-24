import { Gochi_Hand } from 'next/font/google'
import localFont from 'next/font/local'

// One file for each weight: with the variable font, an iPhone showed 600 and 700 as regular.
const anuphan = localFont({
  src: [
    { path: './anuphan-400.woff2', weight: '400' },
    { path: './anuphan-500.woff2', weight: '500' },
    { path: './anuphan-600.woff2', weight: '600' },
    { path: './anuphan-700.woff2', weight: '700' },
  ],
  variable: '--font-anuphan',
})
/** For the site's name only. */
const wordmark = Gochi_Hand({ subsets: ['latin'], weight: '400', variable: '--font-gochi' })

export const fonts = `${anuphan.variable} ${wordmark.variable}`
