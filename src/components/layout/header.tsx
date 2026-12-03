"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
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
  const { setSidebarOpen, sidebarOpen, reset } = useAppStore();
  const router = useRouter();
  // Visitors on public pages (e.g. Support) get no logout button.
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setSignedIn(!!data.user));
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    reset();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? t("closeMenu") : t("openMenu")}
          aria-expanded={sidebarOpen}
          className="-ml-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-ink hover:bg-stone-100 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        {/* Not an h1: every page already has its own. */}
        {title && <p className="truncate text-[15px] font-semibold text-ink">{title}</p>}
      </div>

      <div className="flex flex-shrink-0 items-center gap-1.5">
        <LanguageSwitcher compact />
        {signedIn && (
          <Button variant="ghost" size="icon" onClick={handleLogout} title={t("logout")} aria-label={t("logout")}>
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </Button>
        )}
      </div>
    </header>
  );
}
