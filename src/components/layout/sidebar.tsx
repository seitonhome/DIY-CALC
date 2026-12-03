"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils/cn";
import {
  LayoutDashboard, Package, Cylinder, BookMarked, BarChart3, GitCompare, GraduationCap,
  LifeBuoy, Settings, Shield, X, type LucideIcon,
} from "lucide-react";
import { useAppStore } from "@/store";
import { createClient } from "@/lib/supabase/client";
import { LanguageSwitcher } from "./language-switcher";
import { MATERIALS } from "@/components/ui/materials";

type NavItem = { href: string; icon: LucideIcon; labelKey: string; color?: string };

const NAV_SECTIONS: { key: string; labelKey?: string; items: NavItem[] }[] = [
  {
    key: "main",
    items: [{ href: "/dashboard", icon: LayoutDashboard, labelKey: "dashboard" }],
  },
  {
    key: "calculators",
    labelKey: "calculators",
    items: MATERIALS.map((m) => ({ href: `/calculators/${m.key}`, icon: m.icon, labelKey: m.key, color: m.color })),
  },
  {
    key: "library",
    labelKey: "library",
    items: [
      { href: "/library/materials", icon: Package, labelKey: "library" },
      { href: "/library/molds", icon: Cylinder, labelKey: "library" },
      { href: "/library/formulas", icon: BookMarked, labelKey: "library" },
    ],
  },
  {
    key: "tools",
    items: [
      { href: "/simulator", icon: BarChart3, labelKey: "simulator" },
      { href: "/compare", icon: GitCompare, labelKey: "compare" },
      { href: "/learn", icon: GraduationCap, labelKey: "learn" },
      { href: "/support", icon: LifeBuoy, labelKey: "support" },
    ],
  },
  {
    key: "bottom",
    items: [{ href: "/settings", icon: Settings, labelKey: "settings" }],
  },
];

const ADMIN_ITEM: NavItem = { href: "/admin", icon: Shield, labelKey: "admin" };

/**
 * Phones and tablets: off-canvas drawer opened from the header.
 * Desktop (lg+): always expanded at 240 px with text labels.
 */
export function Sidebar() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tDash = useTranslations("dashboard");
  const tLib = useTranslations("library");
  const tSim = useTranslations("simulator");
  const { sidebarOpen, setSidebarOpen } = useAppStore();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkAdmin() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from("users_profile").select("role").eq("user_id", user.id).single();
      setIsAdmin(profile?.role === "admin");
    }
    checkAdmin();
  }, []);

  function getLabel(href: string): string {
    if (href === "/dashboard") return t("dashboard");
    if (href.startsWith("/calculators/")) {
      const key = href.split("/").pop() as string;
      return (tDash as any)(`quickAccess.${key}`) ?? href;
    }
    if (href === "/library/materials") return (tLib as any)("materials.title");
    if (href === "/library/molds") return (tLib as any)("molds.title");
    if (href === "/library/formulas") return (tLib as any)("formulas.title");
    if (href === "/simulator") return tSim("title");
    if (href === "/compare") return t("compare");
    if (href === "/learn") return t("learn");
    if (href === "/support") return t("support");
    if (href === "/settings") return t("settings");
    if (href === "/admin") return t("admin");
    return href;
  }

  const isActive = (href: string) => pathname.includes(href);
  // Close the drawer after navigating or with Escape (no-op on desktop, where it is always shown).
  const close = () => setSidebarOpen(false);
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sidebarOpen]);

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" aria-hidden="true" onClick={close} />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-dvh w-[264px] flex-col border-r border-border bg-surface max-lg:transition-transform max-lg:duration-200 max-lg:ease-[var(--ease)]",
          sidebarOpen ? "translate-x-0 shadow-[var(--shadow-pop)]" : "-translate-x-full invisible lg:visible",
          "lg:sticky lg:w-60 lg:flex-shrink-0 lg:translate-x-0 lg:shadow-none"
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
          <Link href={`/${locale}/dashboard`} onClick={close} className="flex items-center gap-2.5 rounded-lg">
            <Image src="/DIY.png" alt="" width={36} height={36} className="rounded-[10px]" />
            <span>
              <span className="block font-display text-[17px] font-semibold leading-5 text-ink">DIY Calc Pro</span>
              <span className="block text-xs leading-4 text-ink-subtle">by Seiton Home</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label={t("closeMenu")}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-stone-100 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={t("mainMenu")} className="flex-1 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.key} className="mb-4">
              {section.labelKey && (
                <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {t(section.labelKey as any)}
                </p>
              )}
              <ul>
                {(section.key === "bottom" && isAdmin ? [...section.items, ADMIN_ITEM] : section.items).map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={`/${locale}${item.href}`}
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
                          active ? "bg-gold-tint text-ink" : "text-ink-muted hover:bg-stone-50 hover:text-ink"
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 left-0 w-[3px] rounded-full"
                            style={{ background: item.color ?? "var(--gold)" }}
                          />
                        )}
                        <item.icon
                          className="h-[18px] w-[18px] flex-shrink-0"
                          style={{ color: item.color ?? (active ? "var(--gold-ink)" : undefined) }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{getLabel(item.href)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <LanguageSwitcher />
        </div>
      </aside>
    </>
  );
}
