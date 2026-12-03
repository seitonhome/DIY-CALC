"use client";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { AppLayout } from "@/components/layout/app-layout";
import { ArrowLeft } from "lucide-react";
import { MATERIALS, MATERIAL, type MaterialKey } from "@/components/ui/materials";
import { TechniqueIcon } from "@/components/ui/calculator-shell";
import { RESIN_TECHNIQUES } from "@/lib/calculations/resin";
import { CONCRETE_MIX_TYPES } from "@/lib/calculations/concrete";
import { PLASTER_TYPES } from "@/lib/calculations/plaster";
import { SOAP_TYPES } from "@/lib/calculations/soap";
import type { Locale } from "@/types";

interface ProjectOption {
  value: string;
  label: string;
  description: string;
  technique?: boolean;
}

const CANDLE_TYPE_KEYS = [
  "glass", "molded", "decorative", "pillar", "waxMelt", "tealight",
  "votive", "sculptural", "multilayer", "embeds", "aromatic", "unscented",
];

const MULTI_BASE_MATERIALS = ["candles", "resin", "soap", "concrete", "plaster"] as const;

export default function WizardPage() {
  const t = useTranslations("wizard");
  const tDash = useTranslations("dashboard");
  const tCandles = useTranslations("calculators.candles");
  const locale = useLocale() as Locale;
  const es = locale === "es";
  const router = useRouter();
  const [material, setMaterial] = useState<MaterialKey | null>(null);

  function getOptions(): ProjectOption[] {
    switch (material) {
      case "resin":
        return RESIN_TECHNIQUES.map((tech) => ({
          value: tech.value,
          label: es ? tech.label_es : tech.label_en,
          description: es ? tech.desc_es : tech.desc_en,
          technique: true,
        }));
      case "concrete":
        return Object.entries(CONCRETE_MIX_TYPES).map(([value, v]) => ({
          value,
          label: es ? v.label_es : v.label_en,
          description: es ? v.use_es : v.use_en,
        }));
      case "plaster":
        return Object.entries(PLASTER_TYPES).map(([value, v]) => ({
          value,
          label: es ? v.label_es : v.label_en,
          description: es ? v.use_es : v.use_en,
        }));
      case "soap":
        return Object.entries(SOAP_TYPES).map(([value, v]) => ({
          value,
          label: es ? v.label_es : v.label_en,
          description: es ? v.desc_es : v.desc_en,
        }));
      case "candles":
        return CANDLE_TYPE_KEYS.map((key) => ({
          value: key,
          label: tCandles(`types.${key}` as any),
          description: tCandles(`typeDescriptions.${key}` as any),
        }));
      case "multi":
        return MULTI_BASE_MATERIALS.map((key) => ({
          value: key,
          label: tDash(`quickAccess.${key}` as any),
          description: "",
        }));
      default:
        return [];
    }
  }

  function goToCalculator(value: string) {
    if (!material) return;
    router.push(`/calculators/${material}?type=${value}`);
  }

  const stepLabel = (n: number) => (es ? `Paso ${n} de 2` : `Step ${n} of 2`);

  return (
    <AppLayout title={t("title")}>
      <div className="mb-6 lg:mb-8">
        <h1 className="text-[28px] font-semibold leading-[34px] text-ink lg:text-4xl lg:leading-[42px]">{t("title")}</h1>
        <p className="mt-1.5 text-[15px] text-ink-muted">{t("subtitle")}</p>
      </div>

      {!material ? (
        <section aria-labelledby="wizard-step">
          <p className="text-[13px] font-medium tabular-nums text-ink-subtle">{stepLabel(1)}</p>
          <h2 id="wizard-step" className="mb-4 text-xl font-semibold text-ink">{t("step1Title")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {MATERIALS.map(({ key, icon: Icon, color }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMaterial(key)}
                className="flex min-h-[104px] flex-col items-start justify-between gap-3 rounded-2xl border border-border/70 border-l-[3px] bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:bg-surface-warm"
                style={{ borderLeftColor: color }}
              >
                <Icon className="h-7 w-7" style={{ color }} aria-hidden="true" />
                <span className="font-display text-lg font-semibold text-ink">{tDash(`quickAccess.${key}` as any)}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section aria-labelledby="wizard-step">
          <button
            type="button"
            onClick={() => setMaterial(null)}
            className="-ml-3 mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-ink-muted hover:bg-stone-100 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("back")}
          </button>

          <p className="text-[13px] font-medium tabular-nums text-ink-subtle">{stepLabel(2)}</p>
          <h2 id="wizard-step" className="flex items-center gap-2 text-xl font-semibold text-ink">
            {(() => { const M = MATERIAL[material]; return <M.icon className="h-5 w-5" style={{ color: M.color }} aria-hidden="true" />; })()}
            {material === "multi" ? t("multiQuestion") : t("step2Title")}
          </h2>
          {material === "multi" && (
            <p className="mt-1 text-[15px] text-ink-muted">{t("multiSubtitle")}</p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {getOptions().map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => goToCalculator(opt.value)}
                className="rounded-2xl border border-border/70 bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-gold hover:bg-surface-warm"
              >
                {opt.technique && <TechniqueIcon technique={opt.value} className="mb-2 h-6 w-6 text-mat-resin" />}
                <p className="text-base font-semibold text-ink">{opt.label}</p>
                {opt.description && (
                  <p className="mt-1 text-sm leading-[22px] text-ink-muted">{opt.description}</p>
                )}
              </button>
            ))}
          </div>
        </section>
      )}
    </AppLayout>
  );
}
