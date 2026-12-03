import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  prefix?: string;
  suffix?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, hint, prefix, suffix, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined) ?? autoId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-3 text-sm text-ink-subtle pointer-events-none">{prefix}</span>
          )}
          <input
            id={inputId}
            type={type ?? "text"}
            aria-invalid={error ? true : props["aria-invalid"]}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            className={cn(
              // 16 px text: smaller makes iOS Safari zoom in on focus
              "flex h-12 lg:h-11 w-full rounded-xl border border-border-input bg-surface px-3.5 py-2 text-base text-ink tabular-nums placeholder:text-ink-subtle/80",
              "focus:outline-none focus-visible:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold/50 aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-tint/40",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-stone-50",
              "transition-colors",
              error && "border-danger focus:border-danger focus:ring-red-200",
              prefix && "pl-8",
              suffix && "pr-10",
              className
            )}
            ref={ref}
            {...props}
          />
          {suffix && (
            <span className="absolute right-3.5 text-sm text-ink-subtle pointer-events-none">{suffix}</span>
          )}
        </div>
        {hint && !error && <p id={hintId} className="mt-1.5 text-[13px] leading-[18px] text-ink-subtle">{hint}</p>}
        {error && <p id={errorId} role="alert" className="mt-1.5 text-[13px] leading-[18px] text-danger">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
