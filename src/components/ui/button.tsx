"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[15px] font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        // "secondary": solid ink, for the second action when it needs weight.
        default: "bg-ink text-white hover:bg-stone-800",
        // The one gold action per screen. Ink on gold = 7.06:1 (white was 2.38:1).
        primary: "bg-gold text-ink hover:bg-gold-hover shadow-sm",
        outline: "border border-border-input bg-surface text-ink hover:bg-stone-50",
        ghost: "text-ink-muted hover:bg-stone-100 hover:text-ink",
        destructive: "bg-danger text-white hover:bg-red-600",
        success: "bg-sage text-white hover:bg-emerald-600",
        link: "text-gold-ink underline underline-offset-4 decoration-gold/60 hover:decoration-gold-ink p-0 h-auto",
      },
      size: {
        // 48 px on phones, 44 px from lg up; sm never below 40 px.
        default: "h-12 px-5 lg:h-11",
        sm: "h-10 px-3.5 text-sm",
        lg: "h-12 px-8 text-base",
        xl: "h-14 px-10 text-lg",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, children, disabled, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        // Default to "button" so Save/Export inside a calculator <form> don't also submit it.
        type={asChild ? type : (type ?? "button")}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            {children}
          </>
        ) : children}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
