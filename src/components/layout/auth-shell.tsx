import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import { LanguageSwitcher } from "./language-switcher";

/**
 * One frame for every entry screen (login, register, activate, password
 * recovery, 404): real logo, product name, Fraunces title, white card.
 */
export function AuthShell({
  title,
  subtitle,
  intro,
  children,
  footer,
  showLanguage = true,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  /** Shown between the title and the card (e.g. the value line on login). */
  intro?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  showLanguage?: boolean;
  className?: string;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-bg px-4 py-8 sm:justify-center sm:py-12">
      <main id="contenido" className={cn("w-full max-w-[420px]", className)}>
        <div className="mb-6 text-center">
          <Image src="/DIY.png" alt="" width={96} height={96} priority className="mx-auto h-16 w-16 rounded-[18px] sm:h-24 sm:w-24 sm:rounded-[24px]" />
          <p className="mt-3 font-display text-[15px] font-semibold text-gold-ink">DIY Calc Pro</p>
          <h1 className="mt-1 text-[28px] font-semibold leading-[34px] text-ink">{title}</h1>
          {subtitle && <p className="mx-auto mt-2 max-w-[36ch] text-[15px] leading-[22px] text-ink-muted">{subtitle}</p>}
        </div>
        {intro}
        {children && (
          <div className="rounded-[20px] border border-border/70 bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">{children}</div>
        )}
        {footer && <div className="mt-6 text-center text-[15px] text-ink-muted">{footer}</div>}
        {showLanguage && (
          <div className="mt-4 flex justify-center">
            <LanguageSwitcher />
          </div>
        )}
      </main>
    </div>
  );
}

/** Error box shared by the entry forms. */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-danger-tint px-4 py-3 text-sm text-danger">
      {children}
    </div>
  );
}

export const authLinkClass = "font-semibold text-gold-ink underline underline-offset-4 decoration-gold/60 hover:decoration-gold-ink";
