"use client";
import { useState, useCallback, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AppLayout } from "@/components/layout/app-layout";
import { useCalculatorFeedback, FormErrorSummary } from "@/components/ui/form-feedback";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { TooltipHelp } from "@/components/ui/tooltip";
import { ResultPanel } from "@/components/ui/result-panel";
import { RecipeCard } from "@/components/ui/recipe-card";
import { Badge } from "@/components/ui/badge";
import { StepGuide, type StepGuideStep } from "@/components/ui/step-guide";
import { TipsRotator } from "@/components/ui/tips-rotator";
import { CalcHeader, ResultsEmpty, calcActionsClass, resultsColumnClass } from "@/components/ui/calculator-shell";
import { calculateCandles, WAX_TYPES, type CandleCalculationResult } from "@/lib/calculations/candles";
import { calculateVolume } from "@/lib/calculations/geometry";
import { exportCalculationPDF } from "@/lib/pdf/export";
import type { CandleInputs, CalculationResults, Locale, MoldShape } from "@/types";
import { AlertTriangle, Flame, Save, FileDown, RefreshCw, Scale, Thermometer, Droplets, Clock, Scissors } from "lucide-react";
import { saveFormula } from "@/lib/formulas";
import { getPreferredCurrency } from "@/lib/preferences";
import { CURRENCIES } from "@/lib/currencies";

function getCandleSteps(locale: Locale, waxType: string, isMW: boolean, results: CandleCalculationResult | null): StepGuideStep[] {
  const es = locale === "es";
  const wax = WAX_TYPES[waxType] ?? WAX_TYPES.soy;
  const steps: StepGuideStep[] = [
    { icon: Flame, critical: true, title: es ? "Prepara tu espacio de trabajo" : "Prepare your workspace", description: es ? "Baño maría o fundidor de cera, termómetro a mano, superficie protegida. La cera caliente quema — no la dejes sola en el fuego." : "Double boiler or wax melter, thermometer on hand, protected surface. Hot wax burns — never leave it unattended over heat." },
    { icon: Scale, title: es ? `Pesa y derrite la cera a ${wax.meltPointC} °C` : `Weigh and melt the wax to ${wax.meltPointC} °C`, description: isMW
        ? (es ? `No la dejes hervir. Con la cera ya derretida, agrega el ácido esteárico${results?.stearicAcidG ? ` (${results.stearicAcidG.toFixed(1)} g)` : ""} y remueve hasta disolver — es lo que le da dureza y opacidad a esta cera.` : `Don't let it boil. Once melted, stir in the stearic acid${results?.stearicAcidG ? ` (${results.stearicAcidG.toFixed(1)} g)` : ""} until dissolved — it's what gives this wax its hardness and opacity.`)
        : (es ? "No la dejes hervir — el sobrecalentamiento degrada la cera y la fragancia." : "Don't let it boil — overheating degrades the wax and the fragrance.") },
    { icon: Thermometer, title: es ? `Agrega fragancia a ${wax.fragranceAddTempC} °C` : `Add fragrance at ${wax.fragranceAddTempC} °C`, description: es ? "Espera a que la cera llegue exactamente a esta temperatura antes de agregar fragancia y colorante — muy caliente y se evapora, muy fría y no se integra bien." : "Wait until the wax hits exactly this temperature before adding fragrance and colorant — too hot and it evaporates, too cool and it won't blend in." },
    { icon: Droplets, title: es ? `Vierte a ${wax.pourTempC} °C` : `Pour at ${wax.pourTempC} °C`, description: es ? "Centra el pabilo antes de verter (usa una pinza o palito para sujetarlo derecho). Vierte despacio y por el centro para evitar burbujas." : "Center the wick before pouring (use a wick holder or a stick to keep it straight). Pour slowly through the center to avoid bubbles." },
  ];
  if (wax.needsSecondPour) {
    steps.push({ icon: Clock, title: es ? "Espera 12-24h y haz la 2ª colada" : "Wait 12-24h and do the 2nd pour", description: es ? `Al solidificar verás un hundimiento en el centro — rellénalo con ${results?.secondPourG ? `~${results.secondPourG.toFixed(1)} g` : "un poco"} más de cera a la misma temperatura de vertido.` : `As it solidifies you'll see a sinkhole in the center — fill it with ${results?.secondPourG ? `~${results.secondPourG.toFixed(1)} g` : "a bit"} more wax at the same pour temperature.` });
  }
  steps.push({ icon: Scissors, title: es ? "Deja curar y recorta el pabilo" : "Let it cure and trim the wick", description: es ? "Espera 24-48h antes de encenderla para que la fragancia se asiente. Recorta el pabilo a 6mm cada vez que la vayas a usar." : "Wait 24-48h before burning it so the fragrance settles. Trim the wick to 6mm every time before lighting." });
  return steps;
}

const schema = z.object({
  productName: z.string().default(""),
  candleType: z.string().min(1),
  moldShape: z.string().min(1),
  // Dimensions
  diameter: z.coerce.number().min(0).default(0),
  height: z.coerce.number().min(0).default(0),
  width: z.coerce.number().min(0).default(0),
  length: z.coerce.number().min(0).default(0),
  volumeMl: z.coerce.number().min(0).default(0),
  fillPct: z.coerce.number().min(1).max(100).default(100),
  targetWeightG: z.coerce.number().min(0).default(0),
  densityGml: z.coerce.number().min(0).default(0),
  // Wax
  waxType: z.string().min(1).default("soy"),
  waxCostPerKg: z.coerce.number().min(0).default(0),
  waxMixPct: z.coerce.number().min(0).max(100).default(100),
  wax2Type: z.string().optional(),
  wax2CostPerKg: z.coerce.number().min(0).default(0),
  wax2MixPct: z.coerce.number().min(0).max(100).default(0),
  // Fragrance
  fragranceLoadPct: z.coerce.number().min(0).max(20).default(8),
  fragranceCostPerKg: z.coerce.number().min(0).default(0),
  // Colorant
  colorantAmount: z.coerce.number().min(0).default(0),
  colorantCostPerUnit: z.coerce.number().min(0).default(0),
  // Additives
  stearicAcidAmount: z.coerce.number().min(0).default(0),
  stearicAcidPct: z.coerce.number().min(0).max(30).default(0),
  stearicAcidCost: z.coerce.number().min(0).default(0),
  vybarType: z.string().default("103"),
  vybarAmount: z.coerce.number().min(0).default(0),
  vybarCost: z.coerce.number().min(0).default(0),
  uvInhibitorAmount: z.coerce.number().min(0).default(0),
  uvInhibitorCost: z.coerce.number().min(0).default(0),
  // Wick
  wickType: z.string().default("cotton"),
  wickCostPerUnit: z.coerce.number().min(0).default(0),
  // Production
  units: z.coerce.number().min(1).default(1),
  batchSize: z.coerce.number().min(1).default(1),
  wastePct: z.coerce.number().min(0).max(50).default(5),
  laborCostPerHour: z.coerce.number().min(0).default(0),
  laborHours: z.coerce.number().min(0).default(0),
  energyCost: z.coerce.number().min(0).default(0),
  packagingCost: z.coerce.number().min(0).default(0),
  labelCost: z.coerce.number().min(0).default(0),
  boxCost: z.coerce.number().min(0).default(0),
  shippingCost: z.coerce.number().min(0).default(0),
  taxPct: z.coerce.number().min(0).max(100).default(0),
  platformFeePct: z.coerce.number().min(0).max(100).default(0),
  affiliateFeePct: z.coerce.number().min(0).max(100).default(0),
  desiredMarginPct: z.coerce.number().min(1).max(95).default(35),
  curingTimeHours: z.coerce.number().min(0).default(24),
  productionTimeMin: z.coerce.number().min(0).default(30),
  notes: z.string().default(""),
  currency: z.string().default("USD"),
});

type FormValues = z.infer<typeof schema>;

export default function CandlesCalculatorPage() {
  const t = useTranslations("calculators.candles");
  const tCommon = useTranslations("calculators.common");
  const tRes = useTranslations("calculators.results");
  const tGeo = useTranslations("geometry");
  const locale = useLocale() as Locale;

  const [results, setResults] = useState<CandleCalculationResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const { register, handleSubmit, control, watch, reset, setValue, formState: { isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      candleType: "glass",
      moldShape: "cylinder",
      waxType: "soy",
      wickType: "cotton",
      vybarType: "103",
      fillPct: 100,
      fragranceLoadPct: 8,
      waxMixPct: 100,
      units: 1,
      batchSize: 1,
      wastePct: 5,
      desiredMarginPct: 35,
      curingTimeHours: 24,
      productionTimeMin: 30,
      currency: "USD",
    },
  });

  // Prefill from the wizard (?type=<candleType>)
  // Prefill from the wizard (?type=<candleType>). The delay lets the Radix
  // Select mount before we drive its value programmatically — setting it
  // synchronously on mount gets silently overwritten a tick later.
  useEffect(() => {
    const type = new URLSearchParams(window.location.search).get("type");
    if (!type) return;
    const timer = setTimeout(() => setValue("candleType", type), 50);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    getPreferredCurrency().then((c) => c && setValue("currency", c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moldShape = watch("moldShape") as MoldShape;
  const candleType = watch("candleType");
  const waxType = watch("waxType");
  const fragranceLoadPct = watch("fragranceLoadPct");
  const stearicAcidPct = watch("stearicAcidPct");
  const stearicAcidAmount = watch("stearicAcidAmount");
  const vybarAmount = watch("vybarAmount");
  const vybarType = watch("vybarType");
  const isMoldWax = waxType === "moldWax";

  const { invalidItems, onInvalid, onCalculated, resultsRef } = useCalculatorFeedback();

  const onSubmit = useCallback((data: FormValues) => {
    const dims = {
      diameter: data.diameter,
      height: data.height,
      width: data.width,
      length: data.length,
    };

    const inputs: CandleInputs = {
      ...data,
      dimensions: dims,
    } as unknown as CandleInputs;

    const calc = calculateCandles(inputs);
    setResults(calc);
    setSaved(false);
    onCalculated();
  }, [onCalculated]);

  async function handleSave() {
    if (!results) return;
    setSaving(true);
    try {
      const values = watch();
      const { ok } = await saveFormula({
        category: "candles",
        productName: values.productName,
        units: values.units,
        batchSize: values.batchSize,
        inputData: values,
        results,
        locale,
      });
      setSaved(ok);
      setSaveFailed(!ok);
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    if (!results) return;
    const values = watch();
    await exportCalculationPDF({
      results,
      productName: values.productName || "Vela / Candle",
      category: "candles",
      locale,
      currency: values.currency,
    });
  }

  return (
    <AppLayout title={t("title")}>
      <CalcHeader material="candles" title={t("title")} subtitle={t("subtitle")} />

      <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)}>
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* LEFT: inputs */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            {/* Product name */}
            <Card>
              <CardContent className="pt-5">
                <Input
                  label={tCommon("productName")}
                  placeholder={tCommon("placeholders.candles")}
                  {...register("productName")}
                />
              </CardContent>
            </Card>

            <Tabs defaultValue="mold">
              <TabsList aria-label={tCommon("steps")}>
                <TabsTrigger value="mold">{locale === "es" ? "Molde" : "Mold"}</TabsTrigger>
                <TabsTrigger value="wax">{locale === "es" ? "Cera" : "Wax"}</TabsTrigger>
                <TabsTrigger value="fragrance">{locale === "es" ? "Fragancia" : "Fragrance"}</TabsTrigger>
                <TabsTrigger value="additives">{locale === "es" ? "Aditivos" : "Additives"}</TabsTrigger>
                <TabsTrigger value="production">{locale === "es" ? "Producción" : "Production"}</TabsTrigger>
                <TabsTrigger value="costs">{locale === "es" ? "Costos" : "Costs"}</TabsTrigger>
              </TabsList>

              {/* Mold tab */}
              <TabsContent value="mold">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{locale === "es" ? "Tipo y molde" : "Type & mold"}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Controller
                        control={control}
                        name="candleType"
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger label={t("candleType")}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries({
                                glass: t("types.glass"), molded: t("types.molded"), decorative: t("types.decorative"),
                                pillar: t("types.pillar"), waxMelt: t("types.waxMelt"), tealight: t("types.tealight"),
                                votive: t("types.votive"), sculptural: t("types.sculptural"), multilayer: t("types.multilayer"),
                                embeds: t("types.embeds"), aromatic: t("types.aromatic"), unscented: t("types.unscented"),
                              }).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        )}
                      />

                      <Controller
                        control={control}
                        name="moldShape"
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger label={t("moldShape")}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries({
                                cylinder: t("shapes.cylinder"), cube: t("shapes.cube"), rectangular: t("shapes.rectangular"),
                                sphere: t("shapes.sphere"), hemisphere: t("shapes.hemisphere"), pyramid: t("shapes.pyramid"),
                                cone: t("shapes.cone"), hexagonal: t("shapes.hexagonal"), irregular: t("shapes.irregular"),
                                custom: t("shapes.custom"),
                              }).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    {candleType && (
                      <p className="rounded-lg bg-stone-50 border border-stone-100 px-3 py-2 text-xs text-stone-500">
                        {t(`typeDescriptions.${candleType}` as any)}
                      </p>
                    )}

                    {/* Dimensions based on shape */}
                    <div className="grid gap-3 sm:grid-cols-3">
                      {(moldShape === "cylinder" || moldShape === "cone" || moldShape === "sphere" || moldShape === "hemisphere") && (
                        <Input label={t("dimensions.diameter")} type="number" step="0.1" min="0" {...register("diameter")} suffix="cm" />
                      )}
                      {(moldShape === "cylinder" || moldShape === "cone" || moldShape === "pyramid" || moldShape === "hexagonal" || moldShape === "rectangular") && (
                        <Input label={t("dimensions.height")} type="number" step="0.1" min="0" {...register("height")} suffix="cm" />
                      )}
                      {(moldShape === "rectangular" || moldShape === "cube") && (
                        <>
                          <Input label={t("dimensions.width")} type="number" step="0.1" min="0" {...register("width")} suffix="cm" />
                          <Input label={t("dimensions.length")} type="number" step="0.1" min="0" {...register("length")} suffix="cm" />
                        </>
                      )}
                      {moldShape === "irregular" && (
                        <div className="sm:col-span-3">
                          <div className="rounded-lg bg-sky-50 border border-sky-100 p-4 text-xs text-sky-800 space-y-1 mb-3">
                            <p className="font-semibold">{tGeo("irregularMethod.title")}</p>
                            <p>{tGeo("irregularMethod.step1")}</p>
                            <p>{tGeo("irregularMethod.step2")}</p>
                            <p>{tGeo("irregularMethod.step3")}</p>
                          </div>
                          <Input label={tGeo("irregularMethod.waterAmount")} type="number" min="0" {...register("volumeMl")} suffix="ml" />
                        </div>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      {moldShape !== "irregular" && (
                        <Input label={t("dimensions.capacity")} type="number" min="0" {...register("volumeMl")} suffix="ml" hint={locale === "es" ? "Déjalo en 0 para usar las dimensiones de arriba, o ingresa el volumen total si ya lo conoces." : "Leave at 0 to use the dimensions above, or enter the total volume if you already know it."} />
                      )}
                      <Input label={t("dimensions.fillPct")} type="number" min="1" max="100" {...register("fillPct")} suffix="%" hint={locale === "es" ? "100% = molde lleno" : "100% = full mold"} />
                      <Input label={t("dimensions.targetWeight")} type="number" min="0" {...register("targetWeightG")} suffix="g" hint={locale === "es" ? "Si sabes el peso final deseado" : "If you know the desired final weight"} />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Wax tab */}
              <TabsContent value="wax">
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("wax.title")}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Controller
                        control={control}
                        name="waxType"
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger label={t("wax.type")}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(WAX_TYPES).map(([k, v]) => (
                                <SelectItem key={k} value={k}>{locale === "es" ? v.label_es : v.label_en}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <Input label={t("wax.costPerKg")} type="number" min="0" step="0.01" {...register("waxCostPerKg")} prefix="$" />
                      <Input label={t("wax.mixPct")} type="number" min="0" max="100" {...register("waxMixPct")} suffix="%" />
                    </div>

                    {/* Wax technical data card */}
                    {(() => {
                      const wd = WAX_TYPES[waxType] ?? WAX_TYPES.soy;
                      const isEs = locale === "es";
                      const tags = [
                        isEs ? `Punto fusión: ${wd.meltPointC} °C` : `Melt point: ${wd.meltPointC} °C`,
                        isEs ? `Colar a: ${wd.pourTempC} °C` : `Pour at: ${wd.pourTempC} °C`,
                        isEs ? `Agregar FO a: ${wd.fragranceAddTempC} °C` : `Add FO at: ${wd.fragranceAddTempC} °C`,
                        isEs ? `Fragancia máx: ${wd.maxFragrancePct}%` : `Max fragrance: ${wd.maxFragrancePct}%`,
                        isEs ? `Densidad: ${wd.density} g/ml` : `Density: ${wd.density} g/ml`,
                        wd.needsSecondPour ? (isEs ? "Necesita 2ª colada" : "Needs 2nd pour") : (isEs ? "Sin 2ª colada" : "No 2nd pour"),
                        isEs ? (wd.containerType === "container" ? "Para contenedor" : wd.containerType === "pillar" ? "Para pilar/molde" : "Contenedor o pilar") : (wd.containerType === "container" ? "Container" : wd.containerType === "pillar" ? "Pillar/mold" : "Container or pillar"),
                      ];
                      return (
                        <div style={{ background: "var(--surface-warm)", border: "1.5px solid color-mix(in srgb, var(--gold) 40%, transparent)", borderRadius: 12, padding: "14px 16px" }}>
                          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--gold-ink)", margin: "0 0 5px" }}>{isEs ? wd.label_es : wd.label_en}</p>
                          <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 10px", lineHeight: 1.5 }}>{isEs ? wd.desc_es : wd.desc_en}</p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                            {tags.map((tag, i) => (
                              <span key={i} style={{ fontSize: 13, fontWeight: 600, background: "var(--bg)", color: "var(--gold-ink)", borderRadius: 6, padding: "2px 8px", border: "1px solid var(--border)" }}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Second wax blend */}
                    <div className="rounded-lg border border-dashed border-stone-200 p-4">
                      <p className="text-xs font-medium text-stone-500 mb-3">{locale === "es" ? "Cera secundaria (opcional)" : "Secondary wax (optional)"}</p>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Controller
                          control={control}
                          name="wax2Type"
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value ?? ""}>
                              <SelectTrigger label={t("wax.type")}>
                                <SelectValue placeholder={locale === "es" ? "Ninguna" : "None"} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">—</SelectItem>
                                {Object.entries(WAX_TYPES).filter(([k]) => k !== "custom").map(([k, v]) => (
                                  <SelectItem key={k} value={k}>{locale === "es" ? v.label_es : v.label_en}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                        <Input label={t("wax.costPerKg")} type="number" min="0" step="0.01" {...register("wax2CostPerKg")} prefix="$" />
                        <Input label={t("wax.mixPct")} type="number" min="0" max="100" {...register("wax2MixPct")} suffix="%" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Fragrance tab */}
              <TabsContent value="fragrance">
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("fragrance.title")}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <label className="text-sm font-medium text-stone-700">{t("fragrance.loadPct")}</label>
                          <TooltipHelp text={t("fragrance.tooltipLoad")} />
                        </div>
                        <Input type="number" min="0" max="20" step="0.5" {...register("fragranceLoadPct")} suffix="%" />
                      </div>
                      <Input label={t("fragrance.costPerKg")} type="number" min="0" step="0.01" {...register("fragranceCostPerKg")} prefix="$" />
                    </div>

                    {/* Fragrance warning */}
                    {results?.fragranceWarning && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>{t("warnings.highFragrance")}</span>
                      </div>
                    )}

                    {/* Gel wax cloudiness warning — gel needs a lower non-polar-fragrance threshold than its general max */}
                    {results?.warnings?.includes("gelFragrance") && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>
                          {locale === "es"
                            ? "Con cera de gel, más de 3% de fragancia puede enturbiar la transparencia. Usa solo fragancias no polares y no te pases del 5% máximo."
                            : "With gel wax, over 3% fragrance can cloud its transparency. Use only non-polar fragrances and stay under the 5% max."}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Additives tab */}
              <TabsContent value="additives">
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("additives.title")}</CardTitle></CardHeader>
                  <CardContent className="space-y-6">

                    {/* Colorant */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--ink-subtle)" }}>{t("colorant.title")}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label={t("colorant.amount")} type="number" min="0" step="0.1" {...register("colorantAmount")} suffix="g" hint={t("colorant.tooltipAmount")} />
                        <Input label={t("colorant.costPerUnit")} type="number" min="0" step="0.01" {...register("colorantCostPerUnit")} prefix="$" />
                      </div>
                    </div>

                    {/* Stearic acid / Estearina */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-subtle)" }}>{t("additives.stearicAcid")}</p>
                        {isMoldWax && (
                          <span style={{ fontSize: 13, fontWeight: 700, background: "var(--gold)", color: "white", borderRadius: 5, padding: "1px 6px" }}>
                            {locale === "es" ? "ESENCIAL" : "ESSENTIAL"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs mb-3" style={{ color: "var(--ink-subtle)" }}>{t("additives.stearicHint")}</p>
                      <div className="grid gap-3 sm:grid-cols-3 mb-3">
                        <Input
                          label={t("additives.stearicPct")}
                          type="number" min="0" max="30" step="1"
                          {...register("stearicAcidPct")}
                          suffix="%"
                          hint={t("additives.stearicPctHint")}
                        />
                        <Input label={locale === "es" ? "O cantidad directa (g)" : "Or direct amount (g)"} type="number" min="0" step="0.1" {...register("stearicAcidAmount")} suffix="g" hint={locale === "es" ? "Sobrescribe el %" : "Overrides %"} />
                        <Input label={t("additives.costPerKg")} type="number" min="0" step="0.01" {...register("stearicAcidCost")} prefix="$" suffix="/kg" />
                      </div>

                      {/* Live % indicator for stearic */}
                      {results && results.waxAmountG > 0 && ((stearicAcidPct || 0) > 0 || (stearicAcidAmount || 0) > 0) && (() => {
                        const pct = results.stearicAcidPct as number;
                        const isNone = pct === 0 && isMoldWax;
                        const isLow = isMoldWax && pct > 0 && pct < 5;
                        const isHigh = pct > 20;
                        const isGood = !isNone && !isLow && !isHigh;
                        return (
                          <div className="flex items-start gap-2 rounded-lg p-3 text-sm" style={{
                            background: isHigh ? "var(--danger-tint)" : isLow || isNone ? "var(--warning-tint)" : "var(--sage-tint)",
                            border: `1px solid ${isHigh ? "var(--color-red-200)" : isLow || isNone ? "var(--color-amber-200)" : "var(--color-emerald-200)"}`,
                          }}>
                            <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" style={{ color: isHigh ? "var(--danger)" : isLow || isNone ? "var(--warning-ink)" : "var(--sage)" }} />
                            <div>
                              <p className="font-semibold" style={{ color: isHigh ? "var(--danger)" : isLow || isNone ? "var(--warning-ink)" : "var(--sage)" }}>
                                {pct.toFixed(1)}% {locale === "es" ? "del peso de cera" : "of wax weight"}
                                {isGood && (locale === "es" ? " · rango ideal" : " · ideal range")}
                              </p>
                              {isNone && <p className="text-xs mt-0.5" style={{ color: "var(--warning-ink)" }}>{t("additives.stearicWarnNone")}</p>}
                              {isLow && <p className="text-xs mt-0.5" style={{ color: "var(--warning-ink)" }}>{t("additives.stearicWarnLow")}</p>}
                              {isHigh && <p className="text-xs mt-0.5" style={{ color: "var(--danger)" }}>{t("additives.stearicWarnHigh")}</p>}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Vybar */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-subtle)" }}>{t("additives.vybar")}</p>
                        <span className="text-xs font-medium px-1.5 py-0.5 rounded" style={{ background: "var(--bg)", color: "var(--gold-ink)" }}>
                          {locale === "es" ? "Para velas de molde" : "For molded candles"}
                        </span>
                      </div>

                      {/* Type selector with description */}
                      <div className="rounded-xl p-4 mb-3 space-y-3" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                        <Controller
                          control={control}
                          name="vybarType"
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger label={t("additives.vybarType")}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="103">{t("additives.vybarTypes.103")}</SelectItem>
                                <SelectItem value="260">{t("additives.vybarTypes.260")}</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                        <p className="text-xs" style={{ color: "var(--ink-subtle)" }}>
                          {vybarType === "103" ? t("additives.vybar103Desc") : t("additives.vybar260Desc")}
                        </p>
                        <p className="text-xs font-medium" style={{ color: "var(--gold-ink)" }}>{t("additives.vybarHint")}</p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 mb-3">
                        <Input label={tCommon("weightUnit")} type="number" min="0" step="0.1" {...register("vybarAmount")} suffix="g" />
                        <Input label={t("additives.costPerKg")} type="number" min="0" step="0.01" {...register("vybarCost")} prefix="$" suffix="/kg" />
                      </div>

                      {/* Live % indicator (shown after first calculation) */}
                      {results && results.waxAmountG > 0 && (vybarAmount || 0) > 0 && (() => {
                        const pct = ((vybarAmount || 0) / results.waxAmountG * 100);
                        const isHigh = pct > 1.5;
                        const isLow = pct < 0.5;
                        const isGood = !isHigh && !isLow;
                        return (
                          <div className={`flex items-start gap-2 rounded-lg p-3 text-sm`} style={{
                            background: isHigh ? "var(--danger-tint)" : isLow ? "var(--warning-tint)" : "var(--sage-tint)",
                            border: `1px solid ${isHigh ? "var(--color-red-200)" : isLow ? "var(--color-amber-200)" : "var(--color-emerald-200)"}`,
                          }}>
                            <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" style={{ color: isHigh ? "var(--danger)" : isLow ? "var(--warning-ink)" : "var(--sage)" }} />
                            <div>
                              <p className="font-semibold" style={{ color: isHigh ? "var(--danger)" : isLow ? "var(--warning-ink)" : "var(--sage)" }}>
                                {pct.toFixed(2)}% {locale === "es" ? "del peso de cera" : "of wax weight"}
                                {isGood && (locale === "es" ? " · rango ideal" : " · ideal range")}
                              </p>
                              {isHigh && <p className="text-xs mt-0.5" style={{ color: "var(--danger)" }}>{t("additives.vybarWarnHigh")}</p>}
                              {isLow && <p className="text-xs mt-0.5" style={{ color: "var(--warning-ink)" }}>{t("additives.vybarWarnLow")}</p>}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* UV Inhibitor */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--ink-subtle)" }}>{t("additives.uvInhibitor")}</p>
                      <p className="text-xs mb-3" style={{ color: "var(--ink-subtle)" }}>{t("additives.uvHint")}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label={tCommon("weightUnit")} type="number" min="0" step="0.01" {...register("uvInhibitorAmount")} suffix="g" />
                        <Input label={t("additives.costPerKg")} type="number" min="0" step="0.01" {...register("uvInhibitorCost")} prefix="$" suffix="/kg" />
                      </div>
                    </div>

                    {/* Wick */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--ink-subtle)" }}>{t("wick.title")}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Controller
                          control={control}
                          name="wickType"
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger label={t("wick.type")}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="cotton">{t("wick.types.cotton")}</SelectItem>
                                <SelectItem value="wood">{t("wick.types.wood")}</SelectItem>
                                <SelectItem value="double">{t("wick.types.double")}</SelectItem>
                                <SelectItem value="triple">{t("wick.types.triple")}</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                        <Input label={t("wick.costPerUnit")} type="number" min="0" step="0.01" {...register("wickCostPerUnit")} prefix="$" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Production tab */}
              <TabsContent value="production">
                <Card>
                  <CardHeader><CardTitle className="text-base">{locale === "es" ? "Producción" : "Production"}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input label={tCommon("units")} type="number" min="1" {...register("units")} />
                      <Input label={tCommon("batchSize")} type="number" min="1" {...register("batchSize")} />
                      <Input label={t("productionTime")} type="number" min="0" {...register("productionTimeMin")} suffix="min" />
                      <Input label={t("curingTime")} type="number" min="0" {...register("curingTimeHours")} suffix="h" />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <label className="text-sm font-medium text-stone-700">{tCommon("wastePct")}</label>
                          <TooltipHelp text={tCommon("tooltips.wastePct")} />
                        </div>
                        <Input type="number" min="0" max="50" {...register("wastePct")} suffix="%" />
                      </div>
                    </div>
                    {results?.warnings?.includes("highWaste") && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>{t("warnings.highWaste")}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Costs tab */}
              <TabsContent value="costs">
                <Card>
                  <CardHeader><CardTitle className="text-base">{locale === "es" ? "Costos adicionales" : "Additional costs"}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Controller control={control} name="currency" render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger label={tCommon("currency")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CURRENCIES.map((c) => (
                              <SelectItem key={c.code} value={c.code}>{c.code} — {locale === "es" ? c.label_es : c.label_en}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )} />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <label className="text-sm font-medium text-stone-700">{tCommon("laborCost")}</label>
                          <TooltipHelp text={tCommon("tooltips.laborCost")} />
                        </div>
                        <Input type="number" min="0" step="0.01" {...register("laborCostPerHour")} prefix="$" suffix="/h" />
                      </div>
                      <Input label={tCommon("laborHours")} type="number" min="0" step="0.5" {...register("laborHours")} suffix="h" />
                      <Input label={tCommon("energyCost")} type="number" min="0" step="0.01" {...register("energyCost")} prefix="$" />
                      <Input label={tCommon("packagingCost")} type="number" min="0" step="0.01" {...register("packagingCost")} prefix="$" />
                      <Input label={tCommon("labelCost")} type="number" min="0" step="0.01" {...register("labelCost")} prefix="$" />
                      <Input label={tCommon("boxCost")} type="number" min="0" step="0.01" {...register("boxCost")} prefix="$" />
                      <Input label={tCommon("shippingCost")} type="number" min="0" step="0.01" {...register("shippingCost")} prefix="$" />
                      <Input label={tCommon("taxPct")} type="number" min="0" max="100" {...register("taxPct")} suffix="%" />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <label className="text-sm font-medium text-stone-700">{tCommon("platformFeePct")}</label>
                          <TooltipHelp text={tCommon("tooltips.platformFeePct")} />
                        </div>
                        <Input type="number" min="0" max="100" {...register("platformFeePct")} suffix="%" />
                      </div>
                      <Input label={tCommon("affiliateFeePct")} type="number" min="0" max="100" {...register("affiliateFeePct")} suffix="%" />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <label className="text-sm font-medium text-stone-700">{tCommon("desiredMarginPct")}</label>
                          <TooltipHelp text={tCommon("tooltips.desiredMarginPct")} />
                        </div>
                        <Input type="number" min="1" max="95" {...register("desiredMarginPct")} suffix="%" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Action buttons */}
            <FormErrorSummary items={invalidItems} />
            <div className={calcActionsClass}>
              <Button type="submit" variant="primary" loading={isSubmitting} className="flex-1 lg:flex-none lg:min-w-44">
                <Flame className="h-4 w-4" />
                {tCommon("calculate")}
              </Button>
              <Button type="button" variant="outline" onClick={() => { reset(); setResults(null); }}>
                <RefreshCw className="h-4 w-4" />
                {tCommon("reset")}
              </Button>
            </div>
          </div>

          {/* RIGHT: results */}
          <div ref={resultsRef} className={resultsColumnClass}>
            {results ? (
              <>
                {/* Recipe card — PRIMARY */}
                {(() => {
                  const es = locale === "es";
                  const isMW = watch("waxType") === "moldWax";
                  const wax = WAX_TYPES[watch("waxType")] ?? WAX_TYPES.soy;
                  const isPillar = isMW || watch("candleType") === "molded" || watch("candleType") === "pillar";
                  const waxLabel = isMW
                    ? (es ? "Cera de molde (parafina)" : "Mold wax (paraffin)")
                    // Plain family name from the catalog ("Cera de soja"), never the internal key.
                    : (es ? wax.label_es : wax.label_en).split(" — ")[0];
                  const items: any[] = [
                    { label: es ? "Volumen del molde" : "Mold volume", amount: `${results.totalVolumeML.toFixed(0)} ml` },
                    { separator: true },
                    { label: waxLabel, amount: `${results.waxAmountG.toFixed(1)} g`, highlight: true },
                  ];
                  if (results.stearicAcidG > 0) {
                    items.push({ label: es ? "Estearina (ácido esteárico)" : "Stearin (stearic acid)", amount: `${results.stearicAcidG.toFixed(1)} g`, sub: `${results.stearicAcidPct.toFixed(1)}%`, highlight: isMW });
                  }
                  items.push({ label: es ? "Fragancia" : "Fragrance", amount: `${results.fragranceAmountG.toFixed(1)} g`, sub: `${watch("fragranceLoadPct")}%`, highlight: true });
                  if (results.vybarAmountG > 0) items.push({ label: es ? "Aditivo endurecedor" : "Hardening additive", amount: `${results.vybarAmountG.toFixed(2)} g`, sub: `${results.vybarPct.toFixed(2)}%` });
                  if (results.colorantAmountG > 0) items.push({ label: es ? "Colorante" : "Colorant", amount: `${results.colorantAmountG.toFixed(1)} g` });
                  items.push({ separator: true });
                  items.push({ label: es ? "1 Pabilo" : "1 Wick", amount: es ? "1 pieza" : "1 pc" });
                  if (isPillar && results.secondPourG > 0) {
                    items.push({ separator: true });
                    items.push({
                      label: es ? "2ª vertida (relleno del hundimiento)" : "2nd pour (sinkhole fill)",
                      amount: `~${results.secondPourG.toFixed(1)} g`,
                      sub: "15%",
                      highlight: false,
                    });
                  }
                  const note = isMW
                    ? (es
                        ? "Cera de molde: vierte a 75–80°C. Espera a que solidifique completamente (12–24h). Vierte la 2ª capa para rellenar el hundimiento central. Usa desmoldante antes de verter."
                        : "Mold wax: pour at 75–80°C. Wait until fully solid (12–24h). Pour 2nd layer to fill center sinkhole. Use mold release before pouring.")
                    : (es
                        ? `Derrite la cera, agrega la fragancia a ${wax.fragranceAddTempC} °C y vierte a ${wax.pourTempC} °C.${isPillar || wax.needsSecondPour ? " Guarda un poco de cera para la segunda vertida: el centro se hunde al enfriar." : ""}`
                        : `Melt the wax, add the fragrance at ${wax.fragranceAddTempC} °C and pour at ${wax.pourTempC} °C.${isPillar || wax.needsSecondPour ? " Keep some wax for a second pour: the center sinks as it cools." : ""}`);
                  return (
                    <RecipeCard
                      title={es ? "Lo que necesitas" : "What you need"}
                      locale={locale}
                      items={items}
                      note={note}
                    />
                  );
                })()}

                <StepGuide
                  title={locale === "es" ? "Cómo hacerlo, paso a paso" : "How to make it, step by step"}
                  steps={getCandleSteps(locale, watch("waxType"), watch("waxType") === "moldWax", results)}
                />

                <ResultPanel results={results} locale={locale} currency={watch("currency")} />

                {/* Save / Export */}
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={handleSave} loading={saving} disabled={saved}>
                    <Save className="h-4 w-4" />
                    {saveFailed ? tCommon("saveFailed") : saved ? tCommon("saved") : tCommon("save")}
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={handleExport}>
                    <FileDown className="h-4 w-4" />
                    {tCommon("export")}
                  </Button>
                </div>
              </>
            ) : (
              <ResultsEmpty material="candles" />
            )}
            <TipsRotator locale={locale} category="candles" resultsKey={results} />
          </div>
        </div>
      </form>
    </AppLayout>
  );
}
