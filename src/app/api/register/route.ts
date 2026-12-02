import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkLicenseCode } from "@/lib/licensing";
import { registerSchema, PRIVACY_POLICY_VERSION } from "@/lib/api-schemas";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

export async function POST(request: Request) {
  const ip = clientIp(request);
  // Each attempt also hits Seiton's licensing API: keep code guessing slow.
  if (!rateLimit(`register:${ip}`, 5, 60_000) || !rateLimit(`register-h:${ip}`, 20, 3_600_000)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const consentMissing = parsed.error.issues.some((i) => i.path[0] === "dataConsent" || i.path[0] === "termsAccepted");
    return NextResponse.json({ ok: false, error: consentMissing ? "consent_required" : "invalid_input" }, { status: 400 });
  }
  const { name, email, password, code, captchaToken } = parsed.data;

  if (!(await verifyTurnstile(captchaToken, ip))) {
    return NextResponse.json({ ok: false, error: "captcha_failed" }, { status: 400 });
  }

  const licenseCheck = await checkLicenseCode(code, email);
  if (!licenseCheck.ok) {
    return NextResponse.json(licenseCheck, { status: 400 });
  }

  const supabaseAdmin = createAdminClient();

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  if (createError || !created.user) {
    const isDuplicate = createError?.message?.toLowerCase().includes("already");
    if (!isDuplicate) console.error("[register] createUser failed:", createError?.message);
    return NextResponse.json(
      { ok: false, error: isDuplicate ? "email_taken" : "signup_failed" },
      { status: 400 }
    );
  }

  const { error: licenseError } = await supabaseAdmin
    .from("licenses")
    .update({ status: "active", plan: "premium", activated_at: new Date().toISOString() })
    .eq("user_id", created.user.id);

  if (licenseError) {
    console.error("[register] license update failed:", licenseError.message);
    return NextResponse.json({ ok: false, error: "license_update_failed" }, { status: 500 });
  }

  // Ley 1581: keep proof of the authorization. Needs migration 007; a failure here
  // must not block an account that is already created and paid for.
  const { error: consentError } = await supabaseAdmin
    .from("users_profile")
    .update({ data_consent_at: new Date().toISOString(), privacy_policy_version: PRIVACY_POLICY_VERSION })
    .eq("user_id", created.user.id);
  if (consentError) console.error("[register] consent record failed:", consentError.message);

  return NextResponse.json({ ok: true });
}
