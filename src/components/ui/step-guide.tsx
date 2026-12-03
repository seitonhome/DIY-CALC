import type { LucideIcon } from "lucide-react";
import { ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface StepGuideStep {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Use for safety-critical steps (e.g. lye handling) — renders the badge in red instead of gold. */
  critical?: boolean;
}

interface StepGuideProps {
  title: string;
  steps: StepGuideStep[];
  className?: string;
}

/**
 * Visual step-by-step process guide: a numbered vertical timeline of icon +
 * title + description. Used across calculators to show the artisan exactly
 * how to execute the recipe the calculator just produced, not just its cost.
 */
export function StepGuide({ title, steps, className }: StepGuideProps) {
  if (steps.length === 0) return null;

  return (
    <section aria-label={title} className={cn("animate-rise rounded-2xl border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5", className)}>
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold leading-7 text-ink">
        <ListOrdered className="h-5 w-5 text-gold-ink" aria-hidden="true" />
        {title}
      </h2>
      <ol>
        {steps.map((step, i) => {
          const Icon = step.icon;
          const isLast = i === steps.length - 1;
          return (
            <li key={i} className="relative flex gap-3">
              {!isLast && (
                <div className="absolute left-[19px] top-10 bottom-0 w-px bg-border" aria-hidden="true" />
              )}
              <div
                className={cn(
                  "relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border",
                  step.critical ? "border-red-200 bg-danger-tint text-danger" : "border-amber-200 bg-gold-tint text-gold-ink"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className={cn("min-w-0 flex-1 pt-1.5", isLast ? "pb-1" : "pb-6")}>
                <p className={cn("text-base font-semibold leading-6", step.critical ? "text-danger" : "text-ink")}>
                  <span className="tabular-nums">{i + 1}.</span> {step.title}
                </p>
                <p className="mt-1 text-sm leading-[22px] text-ink-muted">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
