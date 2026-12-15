import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The family project. Both values are public by design (row level security protects the data),
// so they ship as defaults and builds or updates work without extra setup.
// Set EXPO_PUBLIC_SUPABASE_URL to an empty string to run in demo mode.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://qxmsowgijoaaxvwbioxk.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_uOwlnw5THTnUe1HiBNKyow_I9NtkV1H';

/** Null when the app was built without Supabase keys: the app then runs in demo mode. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null;
