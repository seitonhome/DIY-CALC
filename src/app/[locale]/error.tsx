"use client"; // Error boundaries must be Client Components
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";

export default function LocaleError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errors");
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
    }
  }, [error]);

  return (
    <AuthShell title={t("pageTitle")} subtitle={t("pageBody")}>
      <Button variant="primary" className="w-full" onClick={() => retry()}>
        {t("retry")}
      </Button>
    </AuthShell>
  );
}
