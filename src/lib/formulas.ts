import { createClient } from "@/lib/supabase/client";
import type { CalculationResults, Locale } from "@/types";

export type FormulaCategory = "candles" | "resin" | "soap" | "concrete" | "plaster" | "multi";

interface SaveFormulaParams {
  category: FormulaCategory;
  productName: string | null | undefined;
  units: number;
  batchSize: number;
  inputData: unknown;
  results: CalculationResults;
  locale: Locale;
}

export interface RecipeRow { name: string; amount: number; unit: string }

type Num = Record<string, unknown>;
const n = (r: Num, k: string) => (typeof r[k] === "number" ? (r[k] as number) : 0);

/**
 * What to weigh, per unit, taken from the calculator's own result fields. This is
 * what the artisan needs when reopening a formula (the product's point is the mix,
 * not the cost split). Rows with 0 g are left out.
 */
export function recipeFromResults(category: FormulaCategory, results: CalculationResults, inputData: unknown, locale: Locale): RecipeRow[] {
  const r = results as unknown as Num;
  const input = (inputData ?? {}) as Num;
  const es = locale === "es";
  const rows: [string, number, string][] = [];
  switch (category) {
    case "candles":
      rows.push(
        [es ? "Cera" : "Wax", n(r, "waxAmountG"), "g"],
        [es ? "Estearina (ácido esteárico)" : "Stearin (stearic acid)", n(r, "stearicAcidG"), "g"],
        [es ? "Fragancia" : "Fragrance", n(r, "fragranceAmountG"), "g"],
        [es ? "Aditivo endurecedor" : "Hardening additive", n(r, "vybarAmountG"), "g"],
        [es ? "Colorante" : "Colorant", n(r, "colorantAmountG"), "g"],
        [es ? "Segunda vertida" : "Second pour", n(r, "secondPourG"), "g"],
      );
      break;
    case "resin":
      if (n(r, "partAg") > 0) {
        rows.push([es ? "Resina, parte A" : "Resin, part A", n(r, "partAg"), "g"], [es ? "Endurecedor, parte B" : "Hardener, part B", n(r, "partBg"), "g"]);
      } else {
        rows.push([es ? "Resina" : "Resin", n(r, "totalResinG"), "g"]);
      }
      break;
    case "soap": {
      const koh = input.soapType === "liquid";
      if (n(r, "lyeAmountG") > 0) {
        rows.push(
          [es ? "Aceites" : "Oils", n(r, "totalOilsG"), "g"],
          [koh ? (es ? "Sosa potásica (KOH)" : "Potassium hydroxide (KOH)") : (es ? "Sosa cáustica (NaOH)" : "Lye (NaOH)"), n(r, "lyeAmountG"), "g"],
          [input.soapType === "milkSoap" ? (es ? "Leche" : "Milk") : (es ? "Agua" : "Water"), n(r, "waterAmountG"), "g"],
        );
      } else {
        rows.push([es ? "Base de jabón" : "Soap base", n(input, "targetWeightG"), "g"]);
      }
      break;
    }
    case "concrete":
      rows.push(
        [es ? "Cemento" : "Cement", n(r, "cementG"), "g"],
        [es ? "Arena" : "Sand", n(r, "sandG"), "g"],
        [es ? "Agregado" : "Aggregate", n(r, "aggregateG"), "g"],
        [es ? "Fibra de vidrio" : "Glass fiber", n(r, "glassFiberG"), "g"],
        [es ? "Agua" : "Water", n(r, "waterG"), "g"],
      );
      break;
    case "plaster":
      rows.push([es ? "Yeso" : "Plaster", n(r, "plasterG"), "g"], [es ? "Agua" : "Water", n(r, "waterG"), "g"]);
      break;
    case "multi":
      break;
  }
  return rows.filter(([, amount]) => amount > 0).map(([name, amount, unit]) => ({ name, amount: Math.round(amount * 10) / 10, unit }));
}

/**
 * Saves a calculator's "Guardar fórmula" action: creates a row in `formulas`
 * with its recipe in grams in `formula_materials` (multi-material, which has no
 * recipe of its own, keeps the cost split in %), and links it from a new
 * `calculations` row (full inputs and results) for the dashboard feed.
 * Returns ok:false on any database error so the page can say it didn't save.
 */
export async function saveFormula({
  category, productName, units, batchSize, inputData, results, locale,
}: SaveFormulaParams): Promise<{ ok: true } | { ok: false }> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data: formula, error: formulaError } = await supabase
    .from("formulas")
    .insert({
      user_id: user.id,
      name: productName || category,
      category,
    })
    .select()
    .single();

  if (formulaError || !formula) {
    console.error("[saveFormula] formula insert failed:", formulaError?.message);
    return { ok: false };
  }

  const recipe = recipeFromResults(category, results, inputData, locale);
  const rows = recipe.length > 0
    ? recipe.map((item) => ({ formula_id: formula.id, material_name: item.name, amount: item.amount, unit: item.unit }))
    : results.costDistribution.map((item) => ({
        formula_id: formula.id, material_name: item.name, amount: item.percentage, unit: "%", cost: item.cost,
      }));

  const [{ error: materialsError }, { error: calcError }] = await Promise.all([
    rows.length > 0 ? supabase.from("formula_materials").insert(rows) : Promise.resolve({ error: null }),
    supabase.from("calculations").insert({
      user_id: user.id,
      formula_id: formula.id,
      product_name: productName || null,
      category,
      units,
      batch_size: batchSize,
      input_data: inputData,
      results,
      locale,
    }),
  ]);

  if (materialsError || calcError) {
    console.error("[saveFormula] save failed:", materialsError?.message ?? calcError?.message);
    // Don't leave a half-saved formula behind (formula_materials cascade with it).
    await supabase.from("formulas").delete().eq("id", formula.id);
    return { ok: false };
  }

  return { ok: true };
}
