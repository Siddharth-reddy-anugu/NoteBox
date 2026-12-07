import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const configured = Boolean(
  url && key && !url.includes('your-supabase-project') && !key.includes('your-anon-key'),
)

/** Null when Supabase env vars are not set; the app then uses browser-local accounts. */
export const supabase: SupabaseClient | null = configured
  ? createClient(url as string, key as string, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null

export const authMode: 'supabase' | 'local' = supabase ? 'supabase' : 'local'
