import { Anuphan, Gochi_Hand } from 'next/font/google'

const text = Anuphan({ subsets: ['latin', 'thai'], variable: '--font-anuphan' })
/** For the site's name only. */
const wordmark = Gochi_Hand({ subsets: ['latin'], weight: '400', variable: '--font-gochi' })

export const fonts = `${text.variable} ${wordmark.variable}`
