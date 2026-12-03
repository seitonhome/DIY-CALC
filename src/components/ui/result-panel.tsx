"use client";
import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils/cn";
import { costLabel, formatCurrency, formatPct } from "@/lib/utils/format";
import type { CalculationResults, Locale } from "@/types";
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Info, ChevronDown, Wallet } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TooltipHelp } from "@/components/ui/tooltip";
import { PRICE_LOAD_WARNING } from "@/lib/calculations/core";

interface ResultPanelProps {
  results: CalculationResults;
  locale: Locale;
  currency?: string;
  className?: string;
  hideCostDistribution?: boolean;
}

export function ResultPanel({ results, locale, currency = "USD", className, hideCostDistribution }: ResultPanelProps) {
  const t = useTranslations("calculators.results");
  const tRec = useTranslations("calculators.recommendations");
  const tCommon = useTranslations("calculators.common");

  const isHealthy = results.netMargin >= 20;
  const isDanger = results.netMargin < 0;

  const riskColors = {
    low: "text-sage bg-sage-tint border-emerald-200",
    medium: "text-warning-ink bg-warning-tint border-amber-200",
    high: "text-danger bg-danger-tint border-red-200",
  };

  const riskIcons = {
    low: <CheckCircle className="h-4 w-4" />,
    medium: <AlertTriangle className="h-4 w-4" />,
    high: <AlertTriangle className="h-4 w-4" />,
  };

  const fmt = (v: number) => formatCurrency(v, currency, locale);
  const fmtPct = (v: number) => formatPct(v, locale);
  const costsIncomplete = results.totalProductionCost === 0;

  const labelWithTip = (label: string, tip: string) => (
    <span className="flex items-center gap-1 min-w-0">
      <span className="truncate">{label}</span>
      <TooltipHelp className="flex-shrink-0" text={tip} />
    </span>
  );

  return (
    <section aria-label={tCommon("costsTitle")} className={cn("animate-rise space-y-4 rounded-2xl border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5", className)}>
      <h2 className="flex items-center gap-2 text-xl font-semibold leading-7 text-ink">
        <Wallet className="h-5 w-5 text-gold-ink" aria-hidden="true" />
        {tCommon("costsTitle")}
      </h2>

      {/* Missing-costs hint */}
      {costsIncomplete && (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-warm px-4 py-3 text-sm text-ink-muted">
          <Info className="h-4 w-4 flex-shrink-0 mt-0.5 text-gold-ink" aria-hidden="true" />
          <span>{t("costsIncomplete")}</span>
        </div>
      )}

      {/* Margin + fees too high: the suggested price explodes (core.ts divides by 1 - load) */}
      {(results.priceLoadPct ?? 0) >= PRICE_LOAD_WARNING && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-warning-tint px-4 py-3 text-sm text-warning-ink">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t("priceLoadTooHigh", { pct: Math.round((results.priceLoadPct ?? 0) * 100), times: Math.round(1 / Math.max(1 - (results.priceLoadPct ?? 0), 0.01)) })}</span>
        </div>
      )}

      {/* The three numbers people act on */}
      <div className="grid grid-cols-2 gap-3">
        <MetricBox label={t("suggestedPrice")} value={fmt(results.suggestedPrice)} accent="gold" wide />
        <MetricBox label={t("costPerUnit")} value={fmt(results.costPerUnit)} />
        <MetricBox
          label={labelWithTip(t("netMargin"), t("tooltipNetMargin"))}
          value={fmtPct(results.netMargin)}
          accent={isHealthy ? "success" : isDanger ? "danger" : "warning"}
          icon={isHealthy ? <TrendingUp className="h-4 w-4" aria-hidden="true" /> : <TrendingDown className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <details className="group rounded-xl border border-border">
        <summary className="flex min-h-12 items-center justify-between gap-2 px-4 text-sm font-semibold text-ink">
          {tCommon("costsMore")}
          <ChevronDown className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-3 border-t border-border p-3">
          <div className="grid grid-cols-2 gap-3">
            <MetricBox
              label={labelWithTip(t("wholesalePrice"), t("tooltipWholesalePrice"))}
              value={fmt(results.wholesalePrice)}
            />
            <MetricBox
              label={labelWithTip(t("grossMargin"), t("tooltipGrossMargin"))}
              value={fmtPct(results.grossMargin)}
              accent={results.grossMargin >= 30 ? "success" : "warning"}
            />
            <MetricBox
              label={t("profitPerUnit")}
              value={fmt(results.profitPerUnit)}
              accent={results.profitPerUnit >= 0 ? "success" : "danger"}
            />
            <MetricBox label={t("totalProductionCost")} value={fmt(results.totalProductionCost)} />
            <MetricBox label={t("profitPerBatch")} value={fmt(results.profitPerBatch)} />
            <MetricBox label={labelWithTip(t("breakEvenUnits"), t("tooltipBreakEvenUnits"))} value={t("breakEvenCount", { count: results.breakEvenUnits })} />
            <MetricBox label={t("productionTime")} value={`${results.productionTimeMinutes} min`} />
          </div>

          {/* Risk level */}
          <div className={cn("flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium", riskColors[results.riskLevel])}>
            {riskIcons[results.riskLevel]}
            <span>{t("riskLevel")}: {t(`risk${results.riskLevel.charAt(0).toUpperCase() + results.riskLevel.slice(1)}` as any)}</span>
          </div>

          {/* Recommendation */}
          <div className="rounded-xl border border-border bg-surface-warm px-4 py-3">
            <p className="text-sm font-semibold text-ink mb-1">{t("recommendation")}</p>
            <p className="text-sm text-ink-muted">{tRec(results.recommendation as any)}</p>
          </div>

          {/* Cost distribution chart */}
          {!hideCostDistribution && results.costDistribution.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-sm font-semibold text-ink mb-3">{t("costDistribution")}</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={results.costDistribution.map((i) => ({ ...i, name: costLabel(i.name, locale) }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="cost"
                  >
                    {results.costDistribution.map((entry, index) => (
                      <Cell key={index} fill={entry.color ?? "#6E5418"} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [fmt(Number(value)), ""]}
                    contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}

// ── Local helper ────────────────────────────────────────────

type MetricAccent = "default" | "gold" | "success" | "warning" | "danger";

const metricAccentStyles: Record<MetricAccent, string> = {
  default: "bg-surface-warm border-border",
  // Suggested price: a gold rule, not a gradient.
  gold: "bg-surface-warm border-border border-l-[3px] border-l-gold",
  success: "bg-sage-tint border-emerald-200 [&_.metric-value]:text-sage",
  warning: "bg-warning-tint border-amber-200 [&_.metric-value]:text-warning-ink",
  danger: "bg-danger-tint border-red-200 [&_.metric-value]:text-danger",
};

function MetricBox({
  label,
  value,
  accent = "default",
  icon,
  wide,
}: {
  label: React.ReactNode;
  value: string;
  accent?: MetricAccent;
  icon?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn("min-w-0 rounded-xl border p-3", wide && "col-span-2", metricAccentStyles[accent])}>
      <p className={cn("text-[13px] font-medium leading-[18px] text-ink-muted", typeof label === "string" && "truncate")}>{label}</p>
      <div className="metric-value mt-1 flex items-center gap-1 text-ink">
        {icon}
        <p className={cn("truncate font-bold tabular-nums", wide ? "text-[28px] leading-8 text-gold-ink" : "text-lg leading-7")}>{value}</p>
      </div>
    </div>
  );
}
