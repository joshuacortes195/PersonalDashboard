import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// the project url and public key come from .env.local or vercel's settings
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// null when the keys aren't set, and then the dashboard runs on sample data
// the sign in only lives in memory, so every fresh open of the app locks it again until face id
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
