import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkLicenseCode } from "@/lib/licensing";
import { activateSchema } from "@/lib/api-schemas";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`activate:${ip}`, 5, 60_000)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const parsed = activateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json({ ok: false, error: "not_authenticated" }, { status: 401 });
  }
  if (!rateLimit(`activate-user:${user.id}`, 10, 3_600_000)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const result = await checkLicenseCode(parsed.data.code, user.email);
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  // Since migration 006 users can't write their own license row: the server does
  // it with the service role, only after Seiton confirmed the code. user.id comes
  // from the session (getUser), never from the request body.
  const { error: updateError } = await createAdminClient()
    .from("licenses")
    .update({ status: "active", plan: "premium", activated_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (updateError) {
    console.error("[activate-license] license update failed:", updateError.message);
    return NextResponse.json({ ok: false, error: "license_update_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
