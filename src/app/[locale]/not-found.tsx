import Image from "next/image";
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
    <main className="flex min-h-screen items-center justify-center p-6" style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-md rounded-2xl border bg-white px-8 py-10 text-center shadow-sm" style={{ borderColor: "var(--border)" }}>
        <Image src="/DIY.png" alt="DIY Calc Pro" width={72} height={72} className="mx-auto mb-5" style={{ borderRadius: 18 }} />
        <p className="text-sm font-semibold" style={{ color: "var(--gold-ink)" }}>404</p>
        <h1 className="mt-1 text-2xl font-bold text-stone-900" style={{ fontFamily: "Georgia, serif" }}>{t("title")}</h1>
        <p className="mt-3 text-base leading-relaxed text-stone-600">{t("body")}</p>
        <Link
          href={href}
          className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-lg text-base font-semibold shadow-sm"
          style={{ background: "var(--gold)", color: "var(--ink)" }}
        >
          {user ? t("toDashboard") : t("toLogin")}
        </Link>
      </div>
    </main>
  );
}
