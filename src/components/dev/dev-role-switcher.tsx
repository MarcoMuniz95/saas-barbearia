"use client";

import * as React from "react";
import { Shield, Scissors, User, Crown, ChevronUp, LogOut } from "lucide-react";
import type { SessionPayload } from "@/lib/auth/session";
import { formatRolePT } from "@/lib/formatters/br";

const DEMO_ACCOUNTS = [
  {
    label: "1. Super Admin (Dono do SaaS)",
    email: "superadmin@barbersaas.com.br",
    redirectTo: "/super-admin",
    badge: "Global",
    icon: Crown,
  },
  {
    label: "2. Admin — Barbearia Vintage",
    email: "dono@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage/admin",
    badge: "Vintage",
    icon: Shield,
  },
  {
    label: "3. Barbeiro — Mestre Rafael",
    email: "rafael@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage/barbeiro",
    badge: "Vintage",
    icon: Scissors,
  },
  {
    label: "4. Cliente — Gabriel Silveira",
    email: "cliente@barbeariavintage.com.br",
    redirectTo: "/barbearia-vintage",
    badge: "Vintage",
    icon: User,
  },
  {
    label: "2. Admin — Corte Urbano",
    email: "dono@corteurbano.com.br",
    redirectTo: "/corte-urbano/admin",
    badge: "Urbano",
    icon: Shield,
  },
  {
    label: "3. Barbeiro — Lucas Martins",
    email: "lucas@corteurbano.com.br",
    redirectTo: "/corte-urbano/barbeiro",
    badge: "Urbano",
    icon: Scissors,
  },
  {
    label: "4. Cliente — Pedro Henrique",
    email: "cliente@corteurbano.com.br",
    redirectTo: "/corte-urbano",
    badge: "Urbano",
    icon: User,
  },
];

export function DevRoleSwitcher({ session }: { session: SessionPayload | null }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="fixed bottom-16 left-4 z-50 font-sans">
      {open && (
        <div className="mb-2 w-80 rounded-2xl border border-slate-800 bg-slate-950/95 p-3 text-white shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Dev Switcher (4 Perfis RBAC)
              </p>
              <p className="text-[11px] text-slate-400">
                {session
                  ? `Logado: ${session.name} (${formatRolePT(session.role)})`
                  : "Visitante não autenticado"}
              </p>
            </div>
            {session && (
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  title="Sair"
                  className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-red-500/20 hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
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
                        ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                        : "text-slate-200 hover:bg-slate-800/80"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate font-medium">{acc.label}</span>
                    </span>
                    <span className="ml-2 shrink-0 rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {acc.badge}
                    </span>
                  </button>
                </form>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur hover:bg-slate-900"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>
          {session ? formatRolePT(session.role) : "Trocar Perfil Demo"}
        </span>
        <ChevronUp
          className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
