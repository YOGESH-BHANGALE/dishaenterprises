import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getPublicEnv } from "@/config/env";

/**
 * Cookie-less anonymous Supabase client safe inside Next.js `use cache` blocks.
 * Strictly obeys public Row Level Security (active categories, active products, site_settings).
 */
export function createPublicSupabaseClient() {
  const env = getPublicEnv();
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
