"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
  tenant = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  tenant?: boolean;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={!tenant ? { backgroundColor: "#ffffff" } : undefined}
        className={cn(
          "max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border p-6 opacity-100 shadow-2xl sm:rounded-2xl",
          tenant
            ? "border-wl-border bg-wl-surface text-wl-text"
            : "border-stone-200 bg-white text-stone-950",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-heading text-lg font-semibold leading-tight">
              {title}
            </h3>
            {description && (
              <p
                className={cn(
                  "mt-1 text-xs",
                  tenant ? "text-wl-muted" : "text-stone-500"
                )}
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className={cn(
              "rounded-xl p-1.5 transition",
              tenant
                ? "text-wl-muted hover:bg-wl-subtle hover:text-wl-text"
                : "text-stone-400 hover:bg-stone-100 hover:text-stone-900"
            )}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: "#ffffff" }}
        className="flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white text-stone-950 opacity-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-6 py-5">
          <div>
            <h3 className="text-base font-semibold text-stone-950">{title}</h3>
            {description && (
              <p className="mt-0.5 text-xs text-stone-500">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="rounded-xl p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
