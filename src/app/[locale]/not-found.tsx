import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";

export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations("notFound");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const href = user ? `/${locale}/dashboard` : `/${locale}/login`;

  return (
    <AuthShell title={t("title")} subtitle={t("body")}>
      <Button asChild variant="primary" className="w-full">
        <Link href={href}>{user ? t("toDashboard") : t("toLogin")}</Link>
      </Button>
    </AuthShell>
  );
}
