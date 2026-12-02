import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
import { recipeFromResults } from "./formulas";
import type { CalculationResults } from "@/types";

const base = { costDistribution: [{ name: "x", cost: 1, percentage: 100 }] } as unknown as CalculationResults;

describe("recipeFromResults", () => {
  it("saves soap grams with the right lye name, skipping zeros", () => {
    const r = { ...base, totalOilsG: 1000, lyeAmountG: 202.64, waterAmountG: 380 } as unknown as CalculationResults;
    expect(recipeFromResults("soap", r, { soapType: "liquid" }, "es")).toEqual([
      { name: "Aceites", amount: 1000, unit: "g" },
      { name: "Sosa potásica (KOH)", amount: 202.6, unit: "g" },
      { name: "Agua", amount: 380, unit: "g" },
    ]);
  });
  it("candles keep only present ingredients", () => {
    const r = { ...base, waxAmountG: 180, fragranceAmountG: 14.4, stearicAcidG: 0 } as unknown as CalculationResults;
    expect(recipeFromResults("candles", r, {}, "en").map((x) => x.name)).toEqual(["Wax", "Fragrance"]);
  });
  it("multi has no recipe (falls back to the cost split)", () => {
    expect(recipeFromResults("multi", base, {}, "es")).toEqual([]);
  });
});
