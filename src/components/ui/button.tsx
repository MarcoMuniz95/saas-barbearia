import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-stone-950 text-white hover:bg-stone-800 shadow-soft-sm focus-visible:ring-stone-900",
        tenant:
          "bg-wl-primary text-wl-primary-fg hover:bg-wl-primary-hover shadow-soft-sm focus-visible:ring-wl-primary",
        tenantOutline:
          "border border-wl-border bg-wl-surface text-wl-text hover:border-wl-border-strong hover:bg-wl-elevated focus-visible:ring-wl-primary",
        tenantSoft:
          "border border-wl-primary-border bg-wl-primary-soft text-wl-primary hover:bg-wl-primary hover:text-wl-primary-fg focus-visible:ring-wl-primary",
        tenantGhost:
          "text-wl-muted hover:bg-wl-subtle hover:text-wl-text focus-visible:ring-wl-primary",
        outline:
          "border border-stone-200 bg-white text-stone-900 hover:bg-stone-50 hover:border-stone-300 focus-visible:ring-stone-400",
        secondary:
          "bg-stone-100 text-stone-900 hover:bg-stone-200/80 focus-visible:ring-stone-400",
        ghost:
          "text-stone-700 hover:bg-stone-100 hover:text-stone-950 focus-visible:ring-stone-400",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 shadow-soft-sm focus-visible:ring-red-600",
        success:
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-soft-sm focus-visible:ring-emerald-600",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-sm",
        icon: "h-10 w-10",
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
