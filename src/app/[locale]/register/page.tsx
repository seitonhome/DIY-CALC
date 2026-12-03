"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthShell, FormAlert, authLinkClass } from "@/components/layout/auth-shell";
import { BUY_URL } from "@/lib/links";
import { CheckCircle } from "lucide-react";
import { Turnstile, turnstileEnabled } from "@/components/ui/turnstile";
import { authErrorKey } from "@/lib/auth-errors";

export default function RegisterPage() {
  const t = useTranslations("auth.register");
  const tErr = useTranslations("auth.errors");
  const tLogin = useTranslations("auth.login");
  const locale = useLocale();
  const router = useRouter();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  const schema = z.object({
    name: z.string().min(1, tErr("required")),
    email: z.string().email(tErr("invalidEmail")),
    password: z.string().min(8, tErr("minPassword")),
    confirm: z.string().min(1, tErr("required")),
    code: z.string().min(1, tErr("required")),
    agreeToTerms: z.boolean().refine((v) => v === true, { message: t("termsRequired") }),
    dataConsent: z.boolean().refine((v) => v === true, { message: t("dataConsentRequired") }),
  }).refine((d) => d.password === d.confirm, {
    message: tErr("passwordMatch"),
    path: ["confirm"],
  });

  type FormData = z.infer<typeof schema>;

  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { agreeToTerms: false, dataConsent: false },
  });

  async function onSubmit(data: FormData) {
    setError("");
    if (turnstileEnabled && !captchaToken) {
      setError(tErr("captchaPending"));
      return;
    }

    let result: { ok?: boolean; error?: string } | null = null;
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name, email: data.email, password: data.password, code: data.code,
          termsAccepted: data.agreeToTerms, dataConsent: data.dataConsent, captchaToken: captchaToken || undefined,
        }),
      });
      result = await res.json().catch(() => null);
    } catch {
      result = null;
    }
    if (!result?.ok) {
      setError(result ? tErr(authErrorKey(result.error)) : tErr("genericError"));
      // Turnstile tokens are single-use: get a fresh one for the retry.
      setCaptchaToken("");
      setCaptchaKey((k) => k + 1);
      return;
    }

    const supabase = createClient();
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (loginError) {
      setSuccess(true);
      return;
    }

    router.push("/dashboard");
  }

  if (success) {
    return (
      <AuthShell title={t("success")} subtitle={t("successHint")}>
        <CheckCircle className="mx-auto mb-5 h-12 w-12 text-sage" aria-hidden="true" />
        <Button asChild variant="primary" className="w-full">
          <Link href={`/${locale}/login`}>{tLogin("submit")}</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("hasAccount")}{" "}
          <Link href={`/${locale}/login`} className={authLinkClass}>{t("login")}</Link>
        </>
      }
    >
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label={t("name")} placeholder={t("namePlaceholder")} autoComplete="name" error={errors.name?.message} {...register("name")} />
            <Input label={t("email")} type="email" inputMode="email" placeholder={t("emailPlaceholder")} autoComplete="email" error={errors.email?.message} {...register("email")} />
            <Input label={t("password")} type="password" placeholder="••••••••" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
            <Input label={t("confirm")} type="password" placeholder="••••••••" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
            <Input
              label={t("activationCode")}
              placeholder={t("activationCodePlaceholder")}
              className="tracking-widest font-mono text-center uppercase"
              error={errors.code?.message}
              {...register("code")}
              onChange={(e) => {
                const formatted = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, "")
                  .replace(/(.{4})/g, "$1-")
                  .slice(0, 19);
                e.target.value = formatted;
              }}
            />
            <p className="-mt-2 text-[13px] leading-[18px] text-ink-subtle">
              {t("codeHelp")} {t("codeHelpQuestion")}{" "}
              <a href={BUY_URL} target="_blank" rel="noopener" className={authLinkClass}>{t("buy")}</a>
            </p>

            {([
              ["agreeToTerms", t.rich("termsConsent", { terms: (c) => <Link href={`/${locale}/terms`} target="_blank" className={authLinkClass}>{c}</Link> })],
              ["dataConsent", t.rich("dataConsent", { privacy: (c) => <Link href={`/${locale}/privacy`} target="_blank" className={authLinkClass}>{c}</Link> })],
            ] as const).map(([name, text]) => (
              <div key={name}>
                <div className="flex items-start gap-2.5">
                  <Controller
                    control={control}
                    name={name}
                    render={({ field }) => (
                      <Checkbox
                        id={name}
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        error={errors[name]?.message}
                        aria-describedby={errors[name] ? `${name}-error` : undefined}
                        className="mt-0.5"
                      />
                    )}
                  />
                  <label htmlFor={name} className="py-0.5 text-sm leading-5 text-ink">{text}</label>
                </div>
                {errors[name] && (
                  <p id={`${name}-error`} role="alert" className="mt-1 text-[13px] text-danger">{errors[name]?.message}</p>
                )}
              </div>
            ))}

            <Turnstile key={captchaKey} onToken={setCaptchaToken} locale={locale} />

            {error && (
              <FormAlert>{error}</FormAlert>
            )}

            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
              {isSubmitting ? t("loading") : t("submit")}
            </Button>
          </form>
    </AuthShell>
  );
}
