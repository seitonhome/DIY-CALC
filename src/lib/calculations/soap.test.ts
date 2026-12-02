import { describe, expect, it } from "vitest";
import { calculateSoap } from "./soap";
import type { SoapInputs } from "@/types";

// 1 kg of olive oil only, everything else zero
function oliveOnly(overrides: Partial<SoapInputs> = {}) {
  return calculateSoap({
    soapType: "coldProcess", baseCostPerKg: 0, baseAmountG: 0,
    olivePct: 100, coconutPct: 0, palmPct: 0, sheaPct: 0, cocoaPct: 0, otherOilsPct: 0,
    oilsCostPerKg: 0, superfattPct: 3, lyeConcentrationPct: 38,
    fragrancePct: 0, fragranceCostPerKg: 0, essentialOilPct: 0, essentialOilCostPerKg: 0,
    colorantCost: 0, exfoliantCost: 0, additivesCost: 0, curingTimeDays: 28,
    targetWeightG: 1000, units: 1, batchSize: 1, wastePct: 0,
    laborCostPerHour: 0, laborHours: 0, energyCost: 0, packagingCost: 0, labelCost: 0,
    boxCost: 0, shippingCost: 0, taxPct: 0, platformFeePct: 0, affiliateFeePct: 0,
    desiredMarginPct: 35, productionTimeMin: 0, notes: "", currency: "USD",
    ...overrides,
  } as SoapInputs);
}

describe("calculateSoap lye", () => {
  it("NaOH: 1 kg olive, 3 % superfat = 130.0 g", () => {
    expect(oliveOnly().lyeAmountG).toBeCloseTo(129.98, 1);
  });

  it("KOH: 1 kg olive, 3 % superfat ≈ 202.7 g (56.11/40.00, 90 % purity)", () => {
    const koh = oliveOnly({ soapType: "liquid" }).lyeAmountG;
    expect(Math.abs(koh - 202.7)).toBeLessThan(0.5);
  });

  it("respects 0 % superfat instead of falling back to 5 %", () => {
    expect(oliveOnly({ superfattPct: 0 }).lyeAmountG).toBeCloseTo(134, 1);
  });

  it("warns when oils do not add up to 100 %", () => {
    expect(oliveOnly({ olivePct: 80 }).warnings).toContain("oilPctUnder100");
    expect(oliveOnly({ olivePct: 130 }).warnings).toContain("oilPctOver100");
    expect(oliveOnly({ olivePct: 0 }).warnings).toContain("oilPctUnder100");
    expect(oliveOnly().warnings).not.toContain("oilPctUnder100");
  });
});

describe("suggested price load", () => {
  it("reports the share of the price taken by margin + fees", () => {
    const r = oliveOnly({ desiredMarginPct: 60, platformFeePct: 30, taxPct: 15 });
    expect(r.priceLoadPct).toBeCloseTo(1.05, 5);
    expect(oliveOnly().priceLoadPct).toBeCloseTo(0.35, 5);
  });
});
