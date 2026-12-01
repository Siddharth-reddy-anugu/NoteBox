import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const configured = Boolean(
  url && key && !url.includes('your-supabase-project') && !key.includes('your-anon-key'),
)

/** Null when Supabase env vars are not set; the app then uses browser-local accounts. */
export const supabase: SupabaseClient | null = configured ? createClient(url as string, key as string) : null

export const authMode: 'supabase' | 'local' = supabase ? 'supabase' : 'local'
