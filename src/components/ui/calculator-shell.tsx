"use client";
import { useTranslations } from "next-intl";
import { Droplets, Gem, Hand, Mountain, Palette, Snowflake, Sparkles, TreePine, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { MATERIAL, type MaterialKey } from "./materials";

/** Page title for the 6 calculators: material icon + 3 px rule in its color, Fraunces h1. */
export function CalcHeader({
  material,
  title,
  subtitle,
  children,
}: {
  material: MaterialKey;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  const { icon: Icon, color } = MATERIAL[material];
  return (
    <div className="mb-6 border-l-[3px] pl-4 lg:mb-8" style={{ borderColor: color }}>
      <div className="flex items-center gap-3">
        <Icon className="h-6 w-6 flex-shrink-0" style={{ color }} aria-hidden="true" />
        <h1 className="text-[28px] font-semibold leading-[34px] text-ink lg:text-4xl lg:leading-[42px]">{title}</h1>
      </div>
      {subtitle && <p className="mt-1.5 max-w-[60ch] text-[15px] leading-6 text-ink-muted">{subtitle}</p>}
      {children}
    </div>
  );
}

/** Before the first calculation: says where the recipe will appear and what it will contain. */
export function ResultsEmpty({ material }: { material: MaterialKey }) {
  const t = useTranslations("calculators.common");
  const { icon: Icon, color } = MATERIAL[material];
  return (
    <div className="rounded-2xl border border-dashed border-border-input/60 bg-surface-warm px-6 py-12 text-center">
      <Icon className="mx-auto mb-3 h-8 w-8" style={{ color }} aria-hidden="true" />
      <p className="font-display text-xl font-semibold text-ink">{t("emptyTitle")}</p>
      <p className="mx-auto mt-2 max-w-[34ch] text-sm leading-[22px] text-ink-muted">{t("emptyBody")}</p>
    </div>
  );
}

/** Calculate / Reset row: a sticky bottom bar up to 1279 px, inline beside the results from xl. */
export const calcActionsClass =
  "sticky bottom-0 z-10 -mx-4 flex gap-3 border-t border-border bg-bg/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 xl:static xl:mx-0 xl:border-0 xl:bg-transparent xl:p-0 xl:backdrop-blur-none";

/** Result column: sticky beside the form from xl (at 1024 the two columns were too narrow). */
export const resultsColumnClass =
  "min-w-0 space-y-4 scroll-mt-20 xl:col-span-5 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:overscroll-contain xl:pb-2 xl:pr-1";

const RESIN_TECHNIQUE_ICONS: Record<string, LucideIcon> = {
  casting: Snowflake, riverTable: Mountain, coating: TreePine, jewelry: Gem,
  geode: Palette, countertop: UtensilsCrossed, floorArt: Sparkles, flexItems: Hand,
};

/** Lucide icon for a resin technique (replaces the emoji in RESIN_TECHNIQUES). */
export function TechniqueIcon({ technique, className }: { technique: string; className?: string }) {
  const Icon = RESIN_TECHNIQUE_ICONS[technique] ?? Droplets;
  return <Icon className={className} aria-hidden="true" />;
}
