import 'server-only'
import { createTransport } from 'nodemailer'
import type { Post } from '@/features/mail/rounds'
import { gmailPassword, gmailUser } from './env'

/** One mail that hangs must not use up the time of everybody after it. */
const PATIENCE = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 }

type Note = { to: string; subject: string; text: string }

/** Opens the post office, does the work and closes it again. */
export async function withGmail<T>(work: (send: (post: Post | Note) => Promise<void>) => Promise<T>): Promise<T> {
  const user = gmailUser()
  const gmail = createTransport({ service: 'gmail', pool: true, maxConnections: 1, ...PATIENCE, auth: { user, pass: gmailPassword() } })
  try {
    return await work(async (post) => void (await gmail.sendMail({ from: { name: 'Money Pocker', address: user }, ...post })))
  } finally {
    gmail.close()
  }
}

/** A few plain words to the mailbox of the site itself. */
export const noteToSite = (note: Omit<Note, 'to'>) => withGmail((send) => send({ to: gmailUser(), ...note }))
