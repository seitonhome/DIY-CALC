"use client";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import Link from "next/link";
import { LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { useAppStore } from "@/store";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/navigation";

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { user, setSidebarOpen, sidebarOpen, reset } = useAppStore();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    reset();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-white/95 backdrop-blur-sm px-4 lg:px-6" style={{ borderBottom: "1px solid #EDE8E1" }}>
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? t("closeMenu") : t("openMenu")}
          aria-expanded={sidebarOpen}
          className="rounded-lg p-2.5 -ml-2 text-stone-600 hover:bg-stone-50 hover:text-stone-900 transition-colors lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        {/* Not an h1: every page already has its own. */}
        {title && <p className="text-base font-semibold text-stone-900 truncate">{title}</p>}
      </div>

      <div className="flex flex-shrink-0 items-center gap-2">
        <LanguageSwitcher compact />
        <div className="flex items-center gap-2 ml-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold" style={{ background: "#F5F0EA", color: "#A8862A" }}>
            {user?.full_name?.charAt(0)?.toUpperCase() ?? "U"}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title={t("logout")}
            aria-label={t("logout")}
            className="h-10 w-10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>
  );
}
