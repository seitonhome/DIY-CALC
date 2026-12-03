import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { routing } from "@/i18n/routing";
import type { Metadata } from "next";
import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Titles only (h1/h2), with the optical-size axis so large titles get the display cut.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const appName = t("appName");
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://diycalc.seitonhome.com"),
    title: { default: appName, template: `%s | DIY Calc Pro` },
    description: t("description"),
    // Private, license-gated app: the public sales page is seitonhome.com/diy-calc-pro.
    robots: { index: false, follow: false },
    openGraph: {
      title: appName,
      description: t("description"),
      siteName: "Seiton Home",
      locale: locale === "es" ? "es_CO" : "en_US",
      type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: appName }],
    },
    twitter: { card: "summary_large_image", title: appName, description: t("description"), images: ["/og.png"] },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "es" | "en")) {
    notFound();
  }

  // proxy.ts skips next-intl's middleware for protected/admin paths (auth gate
  // runs instead), so requestLocale is never set by the middleware there.
  // Setting it explicitly here makes getMessages()/getTranslations() resolve
  // the correct locale regardless of which middleware path served the request.
  setRequestLocale(locale);

  const messages = await getMessages({ locale });

  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        <NextIntlClientProvider messages={messages} locale={locale}>
          {children}
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
