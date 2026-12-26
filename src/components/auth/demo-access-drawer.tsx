"use client";

import * as React from "react";
import { Crown, Shield, Scissors, User, Sparkles, ArrowRight } from "lucide-react";
import { Modal } from "@/components/ui/dialog";

export function DemoAccessModal({ safeNext }: { safeNext: string }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-xs font-semibold text-stone-700 shadow-soft-sm transition hover:border-stone-300 hover:bg-stone-50"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
        Explorar contas de demonstração
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Contas de Demonstração"
        description="Acesse com 1 clique qualquer perfil das duas barbearias de exemplo (senha padrão: demo123)."
        className="max-w-xl"
      >
        <div className="space-y-5">
          {/* Super Admin */}
          <form action="/api/auth/quick-switch" method="POST">
            <input
              type="hidden"
              name="email"
              value="superadmin@barbersaas.com.br"
            />
            <input type="hidden" name="redirectTo" value="/super-admin" />
            <button
              type="submit"
              className="flex w-full items-center justify-between rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-left transition hover:bg-amber-100/70"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-950 text-amber-400">
                  <Crown className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-950">
                    Super Admin — Gestão Global
                  </p>
                  <p className="text-[11px] text-stone-600">
                    MRR, planos comerciais e barbearias da plataforma
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-stone-500" />
            </button>
          </form>

          {/* Duas Barbearias */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Barbearia Vintage */}
            <div className="rounded-2xl border border-stone-800 bg-[#0C0B09] p-4 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                Barbearia Vintage 1920
              </p>
              <div className="mt-3 space-y-2">
                {[
                  {
                    role: "Gestor da Loja",
                    email: "dono@barbeariavintage.com.br",
                    to:
                      safeNext && safeNext.startsWith("/barbearia-vintage/admin")
                        ? safeNext
                        : "/barbearia-vintage/admin",
                    icon: Shield,
                  },
                  {
                    role: "Barbeiro (Rafael)",
                    email: "rafael@barbeariavintage.com.br",
                    to: "/barbearia-vintage/barbeiro",
                    icon: Scissors,
                  },
                  {
                    role: "Cliente (Gabriel)",
                    email: "cliente@barbeariavintage.com.br",
                    to: "/barbearia-vintage/minha-conta",
                    icon: User,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <form
                      key={item.email}
                      action="/api/auth/quick-switch"
                      method="POST"
                    >
                      <input type="hidden" name="email" value={item.email} />
                      <input type="hidden" name="redirectTo" value={item.to} />
                      <button
                        type="submit"
                        className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#161411] px-3 py-2.5 text-left text-xs transition hover:border-[#D4AF37]/60"
                      >
                        <span className="flex items-center gap-2 font-medium text-stone-100">
                          <Icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                          {item.role}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
                      </button>
                    </form>
                  );
                })}
              </div>
            </div>

            {/* Corte Urbano */}
            <div className="rounded-2xl border border-stone-200 bg-[#F8FAFC] p-4 text-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Corte Urbano Studio
              </p>
              <div className="mt-3 space-y-2">
                {[
                  {
                    role: "Gestor da Loja",
                    email: "dono@corteurbano.com.br",
                    to:
                      safeNext && safeNext.startsWith("/corte-urbano/admin")
                        ? safeNext
                        : "/corte-urbano/admin",
                    icon: Shield,
                  },
                  {
                    role: "Barbeiro (Lucas)",
                    email: "lucas@corteurbano.com.br",
                    to: "/corte-urbano/barbeiro",
                    icon: Scissors,
                  },
                  {
                    role: "Cliente (Pedro)",
                    email: "cliente@corteurbano.com.br",
                    to: "/corte-urbano/minha-conta",
                    icon: User,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <form
                      key={item.email}
                      action="/api/auth/quick-switch"
                      method="POST"
                    >
                      <input type="hidden" name="email" value={item.email} />
                      <input type="hidden" name="redirectTo" value={item.to} />
                      <button
                        type="submit"
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs shadow-sm transition hover:border-blue-600"
                      >
                        <span className="flex items-center gap-2 font-medium text-slate-900">
                          <Icon className="h-3.5 w-3.5 text-blue-600" />
                          {item.role}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-blue-600" />
                      </button>
                    </form>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
