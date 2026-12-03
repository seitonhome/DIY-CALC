"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ClipboardList, Copy } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface RecipeItem {
  label: string;
  amount: string;
  sub?: string;
  highlight?: boolean;
  separator?: boolean;
}

interface RecipeCardProps {
  title: string;
  items: RecipeItem[];
  note?: string;
  locale?: string;
}

/**
 * "What you need": the reason people open the app. The grams are the biggest
 * numbers on the screen (24 px, gold-ink, tabular) so they read at arm's length.
 */
export function RecipeCard({ title, items, note }: RecipeCardProps) {
  const t = useTranslations("calculators.common");
  const [copyState, setCopyState] = useState<"idle" | "ok" | "fail">("idle");

  async function copy() {
    const lines = items.filter((i) => !i.separator).map((i) => `${i.label}: ${i.amount}${i.sub ? ` (${i.sub})` : ""}`);
    try {
      await navigator.clipboard.writeText([title, ...lines, note ?? ""].filter(Boolean).join("\n"));
      setCopyState("ok");
    } catch {
      setCopyState("fail");
    }
    setTimeout(() => setCopyState("idle"), 2500);
  }

  return (
    <section aria-label={title} className="animate-rise overflow-hidden rounded-2xl border border-gold/50 bg-surface-warm shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3 bg-gold-tint px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2 text-xl font-semibold leading-7 text-ink">
          <ClipboardList className="h-5 w-5 flex-shrink-0 text-gold-ink" aria-hidden="true" />
          {title}
        </h2>
        <button
          type="button"
          onClick={copy}
          className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-gold-ink hover:bg-white/60"
        >
          {copyState === "ok" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          <span aria-live="polite">{copyState === "ok" ? t("copied") : copyState === "fail" ? t("copyFailed") : t("copyRecipe")}</span>
        </button>
      </div>

      <ul className="px-4 py-2 sm:px-5">
        {items.map((item, i) => {
          if (item.separator) return <li key={i} aria-hidden="true" className="my-1 h-px bg-border" />;
          return (
            <li key={i} className="flex min-h-12 items-baseline justify-between gap-4 py-2.5">
              <span className={cn("text-base leading-6", item.highlight ? "font-semibold text-ink" : "text-ink-muted")}>
                {item.label}
                {item.sub && <span className="ml-2 text-sm font-medium tabular-nums text-ink-subtle">{item.sub}</span>}
              </span>
              <span
                className={cn(
                  "flex-shrink-0 text-right tabular-nums",
                  item.highlight ? "text-2xl font-bold leading-7 text-gold-ink" : "text-lg font-semibold text-ink"
                )}
              >
                {item.amount}
              </span>
            </li>
          );
        })}
      </ul>

      {note && (
        <p className="border-t border-border bg-surface px-4 py-3 text-sm leading-5 text-ink-muted sm:px-5">{note}</p>
      )}
    </section>
  );
}
