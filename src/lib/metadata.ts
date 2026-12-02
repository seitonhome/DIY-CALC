import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type MetaKey =
  | "dashboard" | "login" | "register" | "activate" | "forgotPassword" | "resetPassword" | "support"
  | "terms" | "privacy" | "settings" | "simulator" | "compare" | "learn" | "wizard" | "admin"
  | "materials" | "molds" | "formulas" | "candles" | "resin" | "soap" | "concrete" | "plaster" | "multi";

/** generateMetadata for a route: a unique, translated <title> (template in [locale]/layout). */
export function routeMetadata(key: MetaKey) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "meta" });
    return { title: t(key) };
  };
}
