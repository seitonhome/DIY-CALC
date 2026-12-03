"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { TIPS, type Tip } from "@/lib/tips";
import { ChevronLeft, ChevronRight, Shuffle, Lightbulb, type LucideIcon } from "lucide-react";
import { MATERIALS } from "./materials";

type PageCategory = "candles" | "resin" | "soap" | "concrete" | "plaster" | "multi";

// Material accent on the icon only; the card itself stays neutral ("Taller sereno").
const THEME: Record<PageCategory, { color: string; icon: LucideIcon }> = Object.fromEntries(
  MATERIALS.map((m) => [m.key, { color: m.color, icon: m.icon }])
) as Record<PageCategory, { color: string; icon: LucideIcon }>;

const GENERAL_THEME = { color: "var(--gold-ink)", icon: Lightbulb };

interface Props {
  locale: string;
  /** Omit for an app-wide random tip (any category). Pass a calculator's
   * category to theme the card and pull technique/material/safety tips
   * specific to that material, plus the shared general/business pool. */
  category?: PageCategory;
  /** Rotation interval while idle, in ms. */
  intervalMs?: number;
  /**
   * Pass a value that changes identity every time the user runs a new
   * calculation (e.g. the `results` object from `setResults(calc)`). Each
   * change jumps to a fresh tip, so tips feel tied to "as you calculate"
   * rather than just a passive background timer.
   */
  resultsKey?: unknown;
  /** Tighter layout for narrow spots. */
  compact?: boolean;
  /** Card label; defaults to "Consejo" / "Tip". */
  title?: string;
}

/**
 * Eye-catching, per-calculator-themed rotating tip card. Shows technique,
 * material, temperature and safety advice pulled from a shared bank
 * (src/lib/tips.ts), pre-shuffled per mount so tips don't repeat until the
 * whole pool has been seen once.
 */
export function TipsRotator({ locale, category, intervalMs = 11000, resultsKey, compact = false, title }: Props) {
  const es = locale === "es";
  const theme = category ? THEME[category] : GENERAL_THEME;
  const Icon = theme.icon;

  // Shuffling with Math.random() must happen client-only: doing it inside a
  // useState initializer runs during SSR too, and the server's shuffle order
  // will differ from the client's, causing a hydration mismatch. Start empty
  // (renders nothing on both server and first client pass) and shuffle once
  // mounted.
  const [pool, setPool] = useState<Tip[]>([]);
  useEffect(() => {
    const relevant = category
      ? TIPS.filter((t) => t.category === category || t.category === "general" || t.category === "business")
      : TIPS;
    setPool([...relevant].sort(() => Math.random() - 0.5));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const advance = useCallback(
    (direction: 1 | -1 = 1) => {
      setVisible(false);
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
      fadeTimer.current = setTimeout(() => {
        setIdx((prev) => (prev + direction + pool.length) % pool.length);
        setVisible(true);
      }, 220);
    },
    [pool.length]
  );

  const shuffleToNew = useCallback(() => {
    setVisible(false);
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(() => {
      setIdx((prev) => {
        if (pool.length <= 1) return prev;
        let next = Math.floor(Math.random() * pool.length);
        if (next === prev) next = (next + 1) % pool.length;
        return next;
      });
      setVisible(true);
    }, 220);
  }, [pool.length]);

  // Idle auto-rotation, paused while the user is typing in a field.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.activeElement?.matches("input, select, textarea, [role=combobox]")) return;
      advance(1);
    }, intervalMs);
    return () => clearInterval(id);
  }, [advance, intervalMs]);

  // Fresh tip whenever a new calculation result comes in.
  const prevResultsKey = useRef(resultsKey);
  useEffect(() => {
    if (resultsKey !== undefined && resultsKey !== prevResultsKey.current) {
      prevResultsKey.current = resultsKey;
      shuffleToNew();
    }
  }, [resultsKey, shuffleToNew]);

  useEffect(() => {
    return () => {
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
    };
  }, []);

  const tip = pool[idx];
  if (!tip) return null;
  const text = es ? tip.es : tip.en;

  const navBtn = "flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-stone-100 hover:text-ink";
  return (
    <aside aria-label={title ?? (es ? "Consejo" : "Tip")} className="rounded-2xl border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2">
        <Icon className="h-[18px] w-[18px] flex-shrink-0" style={{ color: theme.color }} aria-hidden="true" />
        <p className="text-sm font-semibold text-ink">{title ?? (es ? "Consejo" : "Tip")}</p>
        {!compact && <span className="ml-auto text-[13px] tabular-nums text-ink-subtle">{idx + 1}/{pool.length}</span>}
      </div>
      <p
        className="mt-2 min-h-[66px] text-[15px] leading-[22px] text-ink-muted transition-opacity duration-200"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {text}
      </p>
      {!compact && (
        <div className="-mb-2 -mr-2 mt-1 flex items-center justify-end">
          <button type="button" onClick={() => advance(-1)} aria-label={es ? "Consejo anterior" : "Previous tip"} className={navBtn}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={shuffleToNew} aria-label={es ? "Otro consejo" : "Another tip"} className={navBtn}>
            <Shuffle className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => advance(1)} aria-label={es ? "Consejo siguiente" : "Next tip"} className={navBtn}>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
