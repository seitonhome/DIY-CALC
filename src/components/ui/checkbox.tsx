"use client";
import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & { error?: string }
>(({ className, error, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      // 22 px box; the 44 px hit area comes from the <label> that wraps or follows it.
      "relative flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-md border-2 border-border-input bg-surface",
      "after:absolute after:-inset-[11px] after:content-['']",
      "data-[state=checked]:border-gold-ink data-[state=checked]:bg-gold-ink",
      "disabled:cursor-not-allowed disabled:opacity-50",
      error && "border-danger",
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="flex items-center justify-center text-white">
      <Check className="h-3.5 w-3.5" strokeWidth={3} />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
