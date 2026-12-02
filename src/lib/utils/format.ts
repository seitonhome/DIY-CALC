import type { Locale } from "@/types";

export function formatCurrency(
  value: number,
  currency = "USD",
  locale: Locale = "es"
): string {
  const localeStr = locale === "es" ? "es-CO" : "en-US";
  // No forced fraction digits: currencies like CLP/PYG have 0 decimals by
  // convention, so let Intl apply each currency's own default precision.
  return new Intl.NumberFormat(localeStr, {
    style: "currency",
    currency,
  }).format(value);
}

export function formatNumber(value: number, locale: Locale = "es", decimals = 2): string {
  const localeStr = locale === "es" ? "es-CO" : "en-US";
  return new Intl.NumberFormat(localeStr, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPct(value: number, locale: Locale = "es"): string {
  return `${formatNumber(value, locale, 1)}%`;
}

export function formatWeight(value: number, unit: "g" | "kg" | "oz" | "lb", locale: Locale = "es"): string {
  return `${formatNumber(value, locale, 2)} ${unit}`;
}

export function formatVolume(value: number, unit: "ml" | "l" | "oz", locale: Locale = "es"): string {
  return `${formatNumber(value, locale, 2)} ${unit}`;
}

export function gToKg(g: number): number { return g / 1000; }
export function kgToG(kg: number): number { return kg * 1000; }
export function mlToL(ml: number): number { return ml / 1000; }
export function lToMl(l: number): number { return l * 1000; }
export function gToOz(g: number): number { return g * 0.035274; }
export function ozToG(oz: number): number { return oz * 28.3495; }
export function cmToIn(cm: number): number { return cm * 0.393701; }
export function inToCm(inch: number): number { return inch * 2.54; }

/** Engine cost names are "Español / English" pairs; show only the active language. */
export function costLabel(name: string, locale: Locale = "es"): string {
  const parts = name.split(" / ");
  return parts.length === 2 ? parts[locale === "es" ? 0 : 1] : name;
}
