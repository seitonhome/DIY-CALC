import { Droplets, Flame, Layers3, Mountain, Package, Sparkles, type LucideIcon } from "lucide-react";

export type MaterialKey = "candles" | "resin" | "soap" | "concrete" | "plaster" | "multi";

/** One accent per material ("Taller sereno"): used only on the icon and a 3 px rule, never on text. */
export const MATERIALS: { key: MaterialKey; icon: LucideIcon; color: string }[] = [
  { key: "candles", icon: Flame, color: "var(--mat-candles)" },
  { key: "resin", icon: Droplets, color: "var(--mat-resin)" },
  { key: "soap", icon: Sparkles, color: "var(--mat-soap)" },
  { key: "concrete", icon: Mountain, color: "var(--mat-concrete)" },
  { key: "plaster", icon: Layers3, color: "var(--mat-plaster)" },
  { key: "multi", icon: Package, color: "var(--mat-multi)" },
];

export const MATERIAL = Object.fromEntries(MATERIALS.map((m) => [m.key, m])) as Record<MaterialKey, (typeof MATERIALS)[number]>;
