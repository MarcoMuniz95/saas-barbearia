import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-stone-900 text-white",
        secondary: "border-stone-200/80 bg-stone-100 text-stone-700",
        tenant: "border-transparent bg-wl-primary text-wl-primary-fg",
        tenantSoft:
          "border-wl-primary-border bg-wl-primary-soft text-wl-primary",
        success:
          "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        warning:
          "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        destructive:
          "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400",
        info: "border-sky-500/25 bg-sky-500/10 text-sky-700",
        outline: "border-stone-200 text-stone-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
