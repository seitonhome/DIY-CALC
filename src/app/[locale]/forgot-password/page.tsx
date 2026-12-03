"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Input } from "@/components/ui/input";
import { AuthShell, FormAlert } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle, ArrowLeft } from "lucide-react";
import { Turnstile, turnstileEnabled } from "@/components/ui/turnstile";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (turnstileEnabled && !captchaToken) { setError(t("errors.captchaPending")); return; }
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/${locale}/reset-password`,
      captchaToken: captchaToken || undefined,
    });
    if (err) {
      // Supabase's own messages are English and technical; show ours instead.
      setError(err.status === 429 ? t("errors.tooManyRequests") : t("errors.tryLater"));
      setCaptchaToken("");
      setCaptchaKey((k) => k + 1);
    } else setSent(true);
    setLoading(false);
  }

  return (
    <AuthShell
      title={sent ? t("forgotPassword.emailSent") : t("forgotPassword.title")}
      subtitle={sent ? t("forgotPassword.checkInbox") : t("forgotPassword.subtitle")}
      footer={
        <Link href="/login" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToLogin")}
        </Link>
      }
    >
      {sent ? (
        <CheckCircle className="mx-auto h-12 w-12 text-sage" aria-hidden="true" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <Turnstile key={captchaKey} onToken={setCaptchaToken} locale={locale} />
          {error && <FormAlert>{error}</FormAlert>}
          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            {t("forgotPassword.send")}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
