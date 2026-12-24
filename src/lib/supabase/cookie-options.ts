/** No script can read the session: only the server uses it. Secure where the site has https, which a build tried at home does not. */
export const cookieOptions = { httpOnly: true, secure: Boolean(process.env.VERCEL) }
