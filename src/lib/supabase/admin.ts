import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { supabaseSecret, supabaseUrl } from '../env'

/** A client that may do everything. Only for what a user cannot do as themselves, and only after checking who asks. */
export const adminClient = () => createClient(supabaseUrl(), supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false } })
