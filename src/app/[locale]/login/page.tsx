"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell, FormAlert, authLinkClass } from "@/components/layout/auth-shell";
import { Eye, EyeOff, Layers, Scale, Tag } from "lucide-react";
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

  const bullets = [
    { icon: Layers, text: t("bullets.materials") },
    { icon: Scale, text: t("bullets.grams") },
    { icon: Tag, text: t("bullets.price") },
  ];

  return (
    <AuthShell
      title={t("title")}
      subtitle={t("tagline")}
      intro={
        <ul className="mb-6 grid gap-2">
          {bullets.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-[15px] text-ink">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gold-tint">
                <Icon className="h-4 w-4 text-gold-ink" aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      }
      footer={
        <>
          {t("noAccount")}{" "}
          <Link href={`/${locale}/register`} className={authLinkClass}>{t("register")}</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          label={t("email")}
          type="email"
          placeholder={t("emailPlaceholder")}
          inputMode="email"
          error={errors.email?.message}
          autoComplete="email"
          {...register("email")}
        />
        <div className="relative">
          <Input
            id="login-password"
            label={t("password")}
            type={showPass ? "text" : "password"}
            className="pr-12"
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
            className="absolute right-0.5 top-[28px] flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:text-ink"
          >
            {showPass ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>

        <div className="-mt-1 text-right">
          <Link href={`/${locale}/forgot-password`} className={`inline-block py-1 text-sm ${authLinkClass}`}>
            {t("forgot")}
          </Link>
        </div>

        <Turnstile key={captchaKey} onToken={setCaptchaToken} locale={locale} />

        {error && <FormAlert>{error}</FormAlert>}

        <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
          {isSubmitting ? t("loading") : t("submit")}
        </Button>
      </form>
    </AuthShell>
  );
}
