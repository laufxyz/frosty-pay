import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Singleton — reused across calls within the same Node.js process instance.
// Service role bypasses RLS: use ONLY in API Routes / Server Actions.
// NEVER import this file in client components or expose SUPABASE_SERVICE_ROLE_KEY.
let _client: SupabaseClient | null = null

export function createAdminClient(): SupabaseClient {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error('Supabase admin env vars não configuradas (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)')
  }

  _client = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return _client
}
