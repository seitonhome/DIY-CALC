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
import { LanguageSwitcher } from "@/components/layout/language-switcher";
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
      <div className="flex min-h-screen items-center justify-center bg-stone-50 p-4">
        <div className="w-full max-w-md text-center rounded-2xl border border-stone-200 bg-white p-10 shadow-sm">
          <CheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-4" />
          <h2 className="text-xl font-bold text-stone-900 mb-2">{t("success")}</h2>
          <p className="text-sm text-stone-600">{t("successHint")}</p>
          <Button asChild variant="primary" className="mt-6 w-full">
            <Link href={`/${locale}/login`}>{tLogin("submit")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-700 text-white font-black text-xl">D</div>
          <h1 className="text-2xl font-bold text-stone-900">{t("title")}</h1>
          <p className="mt-1 text-sm text-stone-500">{t("subtitle")}</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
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

            {([
              ["agreeToTerms", t.rich("termsConsent", { terms: (c) => <Link href={`/${locale}/terms`} target="_blank" className="font-medium text-[#8A6A1A] underline underline-offset-2">{c}</Link> })],
              ["dataConsent", t.rich("dataConsent", { privacy: (c) => <Link href={`/${locale}/privacy`} target="_blank" className="font-medium text-[#8A6A1A] underline underline-offset-2">{c}</Link> })],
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
                  <label htmlFor={name} className="text-sm leading-snug text-stone-700 py-0.5">{text}</label>
                </div>
                {errors[name] && (
                  <p id={`${name}-error`} role="alert" className="mt-1 text-xs text-red-600">{errors[name]?.message}</p>
                )}
              </div>
            ))}

            <Turnstile key={captchaKey} onToken={setCaptchaToken} locale={locale} />

            {error && (
              <div role="alert" className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
              {isSubmitting ? t("loading") : t("submit")}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-stone-500">
          {t("hasAccount")}{" "}
          <Link href={`/${locale}/login`} className="font-medium text-amber-700 hover:underline">
            {t("login")}
          </Link>
        </p>
        <div className="mt-4 flex justify-center">
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}
