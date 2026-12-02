import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Server-side gate for the paid pages. proxy.ts already does this; repeating it in
 * a server layout means a proxy bypass (like the encoded-URL one, A-01) can't
 * expose the client-only calculator pages again.
 */
export async function requireActiveLicense(locale: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: license } = await supabase.from("licenses").select("status").eq("user_id", user.id).single();
  if (license?.status !== "active") redirect(`/${locale}/activate`);
}
