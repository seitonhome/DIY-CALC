"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle } from "lucide-react";
import { AuthShell, FormAlert, authLinkClass } from "@/components/layout/auth-shell";
import { BUY_URL } from "@/lib/links";
import { authErrorKey } from "@/lib/auth-errors";

// Sales page on the main Seiton site (checkout runs through Hotmart from there).

export default function ActivatePage() {
  const t = useTranslations("auth.activate");
  const tErr = useTranslations("auth.errors");
  const locale = useLocale();
  const router = useRouter();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const schema = z.object({
    code: z.string().min(1, tErr("required")),
  });
  type FormData = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setError("");
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const res = await fetch("/api/activate-license", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: data.code }),
    });
    const result: { ok?: boolean; error?: string } | null = await res.json().catch(() => null);
    if (!result?.ok) {
      setError(result ? tErr(authErrorKey(result.error)) : tErr("genericError"));
      return;
    }

    setSuccess(true);
    setTimeout(() => router.push("/dashboard"), 2000);
  }

  if (success) {
    return (
      <AuthShell title={t("success")} subtitle={t("redirecting")}>
        <CheckCircle className="mx-auto h-12 w-12 text-sage" aria-hidden="true" />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("noCode")}{" "}
          <a href={BUY_URL} target="_blank" rel="noopener" className={authLinkClass}>{t("buy")}</a>
        </>
      }
    >
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t("code")}
              placeholder={t("codePlaceholder")}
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
