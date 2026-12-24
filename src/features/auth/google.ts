import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'

/** Google shows this site as the one that asks, because the visitor goes to Google and back without a stop at the database. */
const GOOGLE = process.env.GOOGLE_SIGN_IN_URL ?? 'https://accounts.google.com/o/oauth2/v2/auth'
// not a secret: it travels in the address of Google's page
const CLIENT_ID = '938656981666-r55j819po6lc99cb9mdb52s6sf4cn90g.apps.googleusercontent.com'
const RETURN_TO = '/auth/google'
const COOKIE = 'google-sign-in'

/** Remembers who asked and where to go after it, and answers with the address of Google's page. */
export async function googlePage(origin: string, next: string): Promise<string> {
  const nonce = randomBytes(32).toString('base64url')
  // Google sends the visitor back with a POST from its own site, and only a cookie like this comes along
  ;(await cookies()).set(COOKIE, `${nonce} ${next}`, { httpOnly: true, secure: true, sameSite: 'none', path: RETURN_TO, maxAge: 600 })
  return `${GOOGLE}?${new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: origin + RETURN_TO,
    response_type: 'id_token',
    response_mode: 'form_post',
    scope: 'openid email profile',
    // Google puts it in the token, so a token that was made for somebody else does not fit this browser
    nonce: createHash('sha256').update(nonce).digest('hex'),
    prompt: 'select_account',
  })}`
}
/** What was remembered. It works once. */
export async function takeRequest(): Promise<{ nonce: string; next: string } | null> {
  const store = await cookies()
  const [nonce, next] = store.get(COOKIE)?.value.split(' ') ?? []
  store.set(COOKIE, '', { secure: true, sameSite: 'none', path: RETURN_TO, maxAge: 0 })
  return nonce ? { nonce, next: next ?? '' } : null
}
