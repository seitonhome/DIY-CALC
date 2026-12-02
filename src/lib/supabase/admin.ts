import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client. Server only (API routes): it bypasses RLS, so never import
 * it from a client component. License rows can only be written through it since
 * migration 006.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
