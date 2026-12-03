"use client";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { TipsRotator } from "@/components/ui/tips-rotator";
import { MATERIALS } from "@/components/ui/materials";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPct } from "@/lib/utils/format";
import { isPremium, isAdmin } from "@/store";
import {
  Flame, Droplets, Sparkles, Mountain, Layers3, Package,
  Plus, AlertTriangle, TrendingUp, BarChart3, Clock, FileDown
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { UserProfile, License, Calculation, Formula, Material, Product, Locale } from "@/types";

interface Props {
  profile: UserProfile | null;
  license: License | null;
  calculations: Calculation[];
  formulas: Formula[];
  materials: Material[];
  products: Product[];
  demoMode?: boolean;
}

const CALC_ICONS: Record<string, React.ElementType> = {
  candles: Flame,
  resin: Droplets,
  soap: Sparkles,
  concrete: Mountain,
  plaster: Layers3,
  multi: Package,
};

const CALC_COLORS: Record<string, string> = {
  candles: "text-mat-candles",
  resin: "text-mat-resin",
  soap: "text-mat-soap",
  concrete: "text-mat-concrete",
  plaster: "text-mat-plaster",
  multi: "text-mat-multi",
};

export function DashboardClient({ profile, license, calculations, formulas, materials, products, demoMode }: Props) {
  const t = useTranslations("dashboard");
  const tNav = useTranslations("nav");
  const locale = useLocale() as Locale;
  const premium = isPremium(license) || isAdmin(profile);

  const userName = profile?.full_name?.split(" ")[0] ?? "";

  // Stats
  const avgCost = products.length > 0
    ? products.reduce((s, p) => s + p.cost_per_unit, 0) / products.length
    : 0;

  const avgMargin = products.length > 0
    ? products.reduce((s, p) => s + p.net_margin, 0) / products.length
    : 0;

  const mostProfitable = [...products].sort((a, b) => b.net_margin - a.net_margin)[0];
  const leastProfitable = [...products].sort((a, b) => a.net_margin - b.net_margin)[0];

  // Chart data: calculations by category
  const calcsByCategory = calculations.reduce<Record<string, number>>((acc, c) => {
    acc[c.category] = (acc[c.category] ?? 0) + 1;
    return acc;
  }, {});

  const chartData = Object.entries(calcsByCategory).map(([name, count]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    count,
  }));

  // Low margin alert
  const lowMarginProducts = products.filter((p) => p.net_margin < 20 && p.is_active);

  const stats = [
    { label: t("stats.formulas"), value: String(formulas.length) },
    { label: t("stats.products"), value: String(products.length) },
    { label: t("stats.avgMargin"), value: products.length ? formatPct(avgMargin, locale) : "—" },
  ];

  return (
    <AppLayout title={tNav("dashboard")}>
      {/* One action first: start a calculation */}
      <section className="mb-6 gap-6 rounded-2xl border border-border/70 bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6 lg:flex lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[34px] text-ink lg:text-4xl lg:leading-[42px]">
            {userName ? t("greeting", { name: userName }) : t("home.question")}
          </h1>
          {userName && <p className="mt-1.5 text-[15px] text-ink-muted">{t("home.question")}</p>}
        </div>
        <Button asChild variant="primary" className="mt-4 w-full sm:w-auto lg:mt-0 lg:flex-shrink-0">
          <Link href={`/${locale}/wizard`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("home.start")}
          </Link>
        </Button>
      </section>

      <nav aria-label={t("quickAccess.title")} className="mb-6">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {MATERIALS.map(({ key, icon: Icon, color }) => (
            <li key={key}>
              <Link
                href={`/${locale}/calculators/${key}`}
                className="flex min-h-14 items-center gap-3 rounded-xl border border-border/70 border-l-[3px] bg-surface px-3.5 py-3 text-[15px] font-medium text-ink shadow-[var(--shadow-card)] transition-colors hover:bg-surface-warm"
                style={{ borderLeftColor: color }}
              >
                <Icon className="h-5 w-5 flex-shrink-0" style={{ color }} aria-hidden="true" />
                {t(`quickAccess.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent calculations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  {t("recentCalcs.title")}
                  <span className="text-xs font-normal text-stone-400">{calculations.length}/10</span>
                </span>
                {calculations.length > 0 && (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/${locale}/calculators`}>{t("recentCalcs.viewAll")}</Link>
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {calculations.length === 0 ? (
                <div className="rounded-xl bg-stone-50 border border-dashed border-stone-200 py-10 text-center">
                  <BarChart3 className="mx-auto h-8 w-8 text-stone-300 mb-3" />
                  <p className="text-sm text-stone-500 mb-4">{t("recentCalcs.empty")}</p>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/${locale}/wizard`}>{t("recentCalcs.startCalc")}</Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-100">
                        <th className="pb-2 text-left font-medium text-stone-400 text-xs uppercase tracking-wider">{t("recentCalcs.product")}</th>
                        <th className="pb-2 text-left font-medium text-stone-400 text-xs uppercase tracking-wider">{t("recentCalcs.type")}</th>
                        <th className="pb-2 text-right font-medium text-stone-400 text-xs uppercase tracking-wider">{t("recentCalcs.cost")}</th>
                        <th className="pb-2 text-right font-medium text-stone-400 text-xs uppercase tracking-wider">{t("recentCalcs.margin")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {calculations.slice(0, 6).map((calc) => {
                        const Icon = CALC_ICONS[calc.category] ?? Package;
                        const iconClass = CALC_COLORS[calc.category] ?? "text-stone-500";
                        const res = calc.results as any;
                        return (
                          <tr key={calc.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="py-2.5 font-medium text-stone-900 truncate max-w-[150px]">
                              {calc.product_name ?? "—"}
                            </td>
                            <td className="py-2.5">
                              <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
                                <Icon className={`h-3.5 w-3.5 ${iconClass}`} aria-hidden="true" />
                                {t(`quickAccess.${calc.category}` as any)}
                              </span>
                            </td>
                            <td className="py-2.5 text-right font-medium text-stone-900">
                              {res?.costPerUnit ? formatCurrency(res.costPerUnit, "USD", locale) : "—"}
                            </td>
                            <td className="py-2.5 text-right">
                              {res?.netMargin != null ? (
                                <Badge variant={res.netMargin >= 20 ? "success" : res.netMargin >= 0 ? "warning" : "danger"}>
                                  {formatPct(res.netMargin, locale)}
                                </Badge>
                              ) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <TipsRotator locale={locale} title={t("home.tip")} />

          <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border/70 bg-surface shadow-[var(--shadow-card)]">
            {stats.map((st) => (
              <div key={st.label} className="min-w-0 px-3 py-4 text-center">
                <dt className="text-[13px] leading-[18px] text-ink-muted">{st.label}</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-ink">{st.value}</dd>
              </div>
            ))}
          </dl>

          {/* Guide download */}
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-gold-tint p-2 flex-shrink-0">
                  <FileDown className="h-4 w-4 text-amber-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900 mb-0.5">
                    {locale === "es" ? "Guía completa en PDF" : "Complete Guide PDF"}
                  </p>
                  <p className="text-xs text-stone-500 mb-3">
                    {locale === "es"
                      ? "Velas, jabones, resina, concreto, yeso — todo el contenido técnico"
                      : "Candles, soaps, resin, concrete, plaster — all technical reference"}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={async () => {
                      const { exportGuidePDF } = await import("@/lib/pdf/guide");
                      await exportGuidePDF(locale as "es" | "en");
                    }}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    {locale === "es" ? "Descargar guía" : "Download guide"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Alerts */}
          <Card>
            <CardHeader>
              <CardTitle>{t("alerts.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {lowMarginProducts.length > 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 p-3 text-sm text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span>{t("alerts.lowMargin", { count: lowMarginProducts.length })}</span>
                  </div>
                )}
                {materials.length === 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-sky-50 border border-sky-100 p-3 text-sm text-sky-800">
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span>{t("alerts.noMaterials")}</span>
                  </div>
                )}
                {formulas.length === 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-stone-50 border border-stone-200 p-3 text-sm text-stone-600">
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span>{t("alerts.noFormulas")}</span>
                  </div>
                )}
                {lowMarginProducts.length === 0 && materials.length > 0 && formulas.length > 0 && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-sm text-emerald-800">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>{t("alerts.allGood", { margin: formatPct(avgMargin, locale) })}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Profitability chart */}
          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t("profitChart.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3D9CC" />
                    <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                    <YAxis tick={{ fontSize: 13 }} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }} />
                    <Bar dataKey="count" fill="#6E5418" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Most/Least profitable */}
          <Card>
            <CardContent className="pt-5 space-y-3">
              {mostProfitable ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-stone-500">{t("stats.mostProfitable")}</span>
                    <Badge variant="success">{formatPct(mostProfitable.net_margin, locale)}</Badge>
                  </div>
                  <p className="text-sm font-semibold text-stone-900 truncate">{mostProfitable.name}</p>
                  {leastProfitable && leastProfitable.id !== mostProfitable.id && (
                    <>
                      <div className="h-px bg-stone-100" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-stone-500">{t("stats.leastProfitable")}</span>
                        <Badge variant={leastProfitable.net_margin >= 0 ? "warning" : "danger"}>
                          {formatPct(leastProfitable.net_margin, locale)}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-stone-900 truncate">{leastProfitable.name}</p>
                    </>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <TrendingUp className="mx-auto h-6 w-6 text-stone-300 mb-2" />
                  <p className="text-sm font-medium text-stone-600">{t("stats.profitableEmptyTitle")}</p>
                  <p className="text-xs text-stone-400 mt-1">{t("stats.profitableEmptyDesc")}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
