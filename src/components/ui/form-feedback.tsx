"use client";
import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { FieldErrors, FieldValues } from "react-hook-form";
import { AlertTriangle } from "lucide-react";

// Finds the visible label of a field: `for` attribute first, then the nearest
// label in a wrapper (some fields use a hand-rolled label + TooltipHelp pair).
function labelFor(el: HTMLInputElement): string | null {
  if (el.id) {
    const byFor = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (byFor?.textContent) return byFor.textContent.trim();
  }
  let node: HTMLElement | null = el.parentElement;
  for (let i = 0; node && i < 4; i++, node = node.parentElement) {
    const label = node.querySelector("label");
    if (label?.textContent) return label.textContent.trim();
  }
  return null;
}

/**
 * Shared "Calculate" feedback for the calculators: explains which fields are out
 * of range (instead of the button silently doing nothing) and, on phones, scrolls
 * down to the results once they're ready.
 */
export function useCalculatorFeedback() {
  const t = useTranslations("calculators.common.validation");
  const [invalidItems, setInvalidItems] = useState<string[] | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const clearInvalid = useCallback(() => {
    document.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute("aria-invalid"));
    setInvalidItems(null);
  }, []);

  const showInvalid = useCallback((messages: string[], focusEl?: HTMLElement | null) => {
    setInvalidItems([...new Set(messages)]);
    focusEl?.focus({ preventScroll: true });
    focusEl?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  const onInvalid = useCallback(<T extends FieldValues>(errors: FieldErrors<T>) => {
    clearInvalid();
    const messages: string[] = [];
    let first: HTMLInputElement | null = null;
    for (const name of Object.keys(errors)) {
      const el = document.querySelector<HTMLInputElement>(`[name="${CSS.escape(name)}"]`);
      if (!el) { messages.push(t("hiddenField")); continue; }
      el.setAttribute("aria-invalid", "true");
      first ??= el;
      const { min, max, value } = el;
      const rule = value.trim() === "" ? t("required")
        : min && max ? t("range", { min, max })
        : min ? t("min", { min })
        : max ? t("max", { max })
        : t("invalid");
      messages.push(`${labelFor(el) ?? t("field")}: ${rule}`);
    }
    showInvalid(messages, first);
  }, [clearInvalid, showInvalid, t]);

  const onCalculated = useCallback(() => {
    clearInvalid();
    // Below the lg breakpoint the results column sits under a long form.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  }, [clearInvalid]);

  return { invalidItems, onInvalid, onCalculated, showInvalid, clearInvalid, resultsRef };
}

export function FormErrorSummary({ items }: { items: string[] | null }) {
  const t = useTranslations("calculators.common.validation");
  if (!items?.length) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
      <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-semibold">{t("title")}</p>
        <ul className="mt-1 list-disc pl-4 space-y-0.5">
          {items.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </div>
    </div>
  );
}
