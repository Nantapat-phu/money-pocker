function read(name: string, value: string | undefined): string {
  if (!value) throw new Error(`The setting ${name} is missing. See the README.`)
  return value
}

// Next.js replaces these by their value, so each name has to be written out in full.
export const supabaseUrl = () => read('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
export const supabaseKey = () => read('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
/** Never leaves the server: it opens everything. */
export const supabaseSecret = () => read('SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY)
export const gmailUser = () => read('GMAIL_USER', process.env.GMAIL_USER).trim()
/** Google shows it in four groups, and it is easily copied with the spaces between them. */
export const gmailPassword = () => read('GMAIL_APP_PASSWORD', process.env.GMAIL_APP_PASSWORD).replace(/\s/g, '')
