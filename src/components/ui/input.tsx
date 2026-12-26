import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  tenant?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, tenant = false, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border px-3.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
          tenant
            ? "border-wl-border bg-wl-bg text-wl-text placeholder:text-wl-muted focus-visible:border-wl-primary focus-visible:ring-wl-primary/30"
            : "border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus-visible:border-stone-900 focus-visible:ring-stone-900/15",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
