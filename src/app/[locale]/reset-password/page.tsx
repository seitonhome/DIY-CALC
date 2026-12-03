"use client";
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";
import { AuthShell, FormAlert } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle, XCircle } from "lucide-react";

export default function ResetPasswordPage() {
  const t = useTranslations("auth.resetPassword");
  const tErr = useTranslations("auth.errors");
  const locale = useLocale();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [validLink, setValidLink] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const schema = z.object({
    password: z.string().min(8, tErr("minPassword")),
    confirm: z.string().min(1, tErr("required")),
  }).refine((d) => d.password === d.confirm, {
    message: tErr("passwordMatch"),
    path: ["confirm"],
  });

  type FormData = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValidLink(true);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setValidLink(!!session);
      setReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function onSubmit(data: FormData) {
    setError("");
    const supabase = createClient();
    const { error: authError } = await supabase.auth.updateUser({ password: data.password });
    if (authError) {
      setError(tErr("genericError"));
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push("/login"), 2000);
  }

  if (!ready) return null;

  if (success) {
    return (
      <AuthShell title={t("success")} subtitle={`${t("goToLogin")}...`}>
        <CheckCircle className="mx-auto h-12 w-12 text-sage" aria-hidden="true" />
      </AuthShell>
    );
  }

  if (!validLink) {
    return (
      <AuthShell title={t("invalidLink")}>
        <XCircle className="mx-auto mb-5 h-12 w-12 text-danger" aria-hidden="true" />
        <Button asChild variant="primary" className="w-full">
          <Link href={`/${locale}/forgot-password`}>{t("requestNewLink")}</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label={t("password")}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Input
          label={t("confirm")}
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        {error && <FormAlert>{error}</FormAlert>}
        <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
          {isSubmitting ? t("loading") : t("submit")}
        </Button>
      </form>
    </AuthShell>
  );
}
