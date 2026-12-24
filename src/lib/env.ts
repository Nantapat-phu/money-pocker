function read(name: string, value: string | undefined): string {
  if (!value) throw new Error(`The setting ${name} is missing. See the README.`)
  return value
}

// Next.js replaces these by their value, so each name has to be written out in full.
export const supabaseUrl = () => read('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
export const supabaseKey = () => read('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
/** Never leaves the server: it opens everything. */
export const supabaseSecret = () => read('SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY)
