"use client";

import * as React from "react";
import { Shield, Scissors, User, Crown, LogOut, SlidersHorizontal, X } from "lucide-react";
import type { SessionPayload } from "@/lib/auth/session";
import { formatRolePT } from "@/lib/formatters/br";

const DEMO_ACCOUNTS = [
  {
    label: "Super Admin — Gestão da Plataforma",
    email: "superadmin@barbersaas.com.br",
    redirectTo: "/super-admin",
    badge: "Plataforma",
    icon: Crown,
  },
  {
    label: "Admin — Barbearia Vintage 1920",
    email: "dono@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage/admin",
    badge: "Vintage",
    icon: Shield,
  },
  {
    label: "Barbeiro — Mestre Rafael",
    email: "rafael@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage/barbeiro",
    badge: "Vintage",
    icon: Scissors,
  },
  {
    label: "Cliente — Gabriel Silveira",
    email: "cliente@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage",
    badge: "Vintage",
    icon: User,
  },
  {
    label: "Admin — Corte Urbano Studio",
    email: "dono@corteurbano.com.br",
    redirectTo: "/corte-urbano/admin",
    badge: "Urbano",
    icon: Shield,
  },
  {
    label: "Barbeiro — Lucas Martins",
    email: "lucas@corteurbano.com.br",
    redirectTo: "/corte-urbano/barbeiro",
    badge: "Urbano",
    icon: Scissors,
  },
  {
    label: "Cliente — Pedro Henrique",
    email: "cliente@corteurbano.com.br",
    redirectTo: "/corte-urbano",
    badge: "Urbano",
    icon: User,
  },
];

export function DevRoleSwitcher({ session }: { session: SessionPayload | null }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="fixed right-0 top-1/2 z-40 -translate-y-1/2 font-sans">
      {open && (
        <div className="animate-scale-in fixed right-3 top-1/2 z-50 w-80 max-w-[calc(100vw-24px)] -translate-y-1/2 rounded-2xl border border-stone-800 bg-stone-950/95 p-3.5 text-white shadow-2xl backdrop-blur-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Modo Demonstração
              </p>
              <p className="truncate text-[11px] text-stone-400">
                {session
                  ? `${session.name} · ${formatRolePT(session.role)}`
                  : "Visitante (não autenticado)"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {session && (
                <form action="/api/auth/logout" method="POST">
                  <button
                    type="submit"
                    title="Encerrar sessão"
                    className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-500/15 hover:text-red-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar alternador"
                className="rounded-lg p-1.5 text-stone-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto pr-0.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const isCurrent = session?.email === acc.email;
              return (
                <form key={acc.email} action="/api/auth/quick-switch" method="POST">
                  <input type="hidden" name="email" value={acc.email} />
                  <input type="hidden" name="redirectTo" value={acc.redirectTo} />
                  <button
                    type="submit"
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition ${
                      isCurrent
                        ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40"
                        : "text-stone-200 hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate font-medium">{acc.label}</span>
                    </span>
                    <span className="ml-2 shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-stone-300">
                      {acc.badge}
                    </span>
                  </button>
                </form>
              );
            })}
          </div>
          <p className="mt-2.5 border-t border-white/10 pt-2 text-[10px] text-stone-500">
            Atalho: Ctrl + Shift + D para abrir ou fechar
          </p>
        </div>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Alternar perfil de demonstração (Ctrl+Shift+D)"
          aria-label="Alternar perfil de demonstração"
          className="flex h-10 items-center gap-1.5 rounded-l-xl border border-r-0 border-white/15 bg-stone-950/80 px-2.5 text-[11px] font-medium text-stone-200 shadow-lg backdrop-blur-md transition hover:bg-stone-950 hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden xl:inline">Demo</span>
        </button>
      )}
    </div>
  );
}
