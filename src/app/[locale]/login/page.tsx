"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Eye, EyeOff } from "lucide-react";
import { Turnstile, turnstileEnabled } from "@/components/ui/turnstile";

export default function LoginPage() {
  const t      = useTranslations("auth.login");
  const tErr   = useTranslations("auth.errors");
  const locale = useLocale();
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [error,    setError]    = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey,   setCaptchaKey]   = useState(0);

  const schema = z.object({
    email:    z.string().email(tErr("invalidEmail")),
    password: z.string().min(1, tErr("required")),
  });
  type FormData = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setError("");
    if (turnstileEnabled && !captchaToken) { setError(tErr("captchaPending")); return; }
    const supabase = createClient();
    // With Bot Protection on in Supabase Auth, Supabase verifies this token itself.
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: data.email, password: data.password,
      options: captchaToken ? { captchaToken } : undefined,
    });
    if (authError) {
      setError(authError.status === 429 ? tErr("tooManyRequests") : /captcha/i.test(authError.message) ? tErr("captchaFailed") : tErr("invalidCredentials"));
      setCaptchaToken("");
      setCaptchaKey((k) => k + 1);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <Image src="/DIY.png" alt="DIY Calc Pro" width={216} height={216} style={{ borderRadius: 40 }} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)", margin: "0 0 4px", fontFamily: "Georgia, serif" }}>
            DIY Calc Pro
          </h1>
          <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: 0 }}>{t("subtitle")}</p>
        </div>

        {/* Card */}
        <div style={{ background: "white", borderRadius: 20, border: "1px solid #EDE8E1", padding: "32px 32px 28px", boxShadow: "0 4px 24px rgba(0,0,0,0.06)" }}>
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Input
              label={t("email")}
              type="email"
              placeholder={t("emailPlaceholder")}
              inputMode="email"
              error={errors.email?.message}
              autoComplete="email"
              {...register("email")}
            />
            <div style={{ position: "relative" }}>
              <Input
                id="login-password"
                label={t("password")}
                type={showPass ? "text" : "password"}
                className="pr-11"
                placeholder="••••••••"
                error={errors.password?.message}
                autoComplete="current-password"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                aria-label={showPass ? t("hidePassword") : t("showPassword")}
                aria-pressed={showPass}
                aria-controls="login-password"
                className="focus-visible:outline-2 focus-visible:outline-gold-ink"
                style={{ position: "absolute", right: 0, top: 26, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", borderRadius: 10, cursor: "pointer", color: "var(--ink-muted)" }}
              >
                {showPass ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>

            <div style={{ textAlign: "right", marginTop: -8 }}>
              <Link href={`/${locale}/forgot-password`} style={{ fontSize: 13, color: "var(--gold-ink)", textDecoration: "none", display: "inline-block", padding: "4px 0" }}>
                {t("forgot")}
              </Link>
            </div>

            <Turnstile key={captchaKey} onToken={setCaptchaToken} locale={locale} />

            {error && (
              <div role="alert" style={{ background: "var(--danger-tint)", border: "1px solid var(--color-red-200)", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "var(--danger)" }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: "100%", padding: "13px", background: "var(--gold)", color: "var(--ink)",
                border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700,
                cursor: isSubmitting ? "not-allowed" : "pointer", opacity: isSubmitting ? 0.7 : 1,
                boxShadow: "0 4px 16px #C9A34755"
              }}
            >
              {isSubmitting ? t("loading") : t("submit")}
            </button>
          </form>

        </div>

        <p style={{ marginTop: 20, textAlign: "center", fontSize: 13, color: "var(--ink-muted)" }}>
          {t("noAccount")}{" "}
          <Link href={`/${locale}/register`} style={{ fontWeight: 600, color: "var(--gold-ink)", textDecoration: "none", display: "inline-block", padding: "4px 0" }}>
            {t("register")}
          </Link>
        </p>

        <div style={{ marginTop: 16, display: "flex", justifyContent: "center" }}>
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}
