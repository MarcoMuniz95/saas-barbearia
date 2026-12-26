import Link from "next/link";
import {
  Scissors,
  Crown,
  Shield,
  User,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";

const ERROR_MESSAGES: Record<string, string> = {
  super_admin_required:
    "Acesso restrito: apenas o Super Admin do SaaS pode acessar o painel global.",
  acesso_restrito_super_admin:
    "Acesso restrito: apenas o Super Admin do SaaS pode acessar este módulo.",
  cross_tenant_denied:
    "Isolamento Multi-Tenant ativo: sua conta pertence a outra barbearia e não tem permissão neste tenant.",
  isolamento_tenant_bloqueado:
    "Isolamento Multi-Tenant ativo: acesso administrativo bloqueado para outro tenant.",
  barber_access_denied:
    "Permissão negada: apenas profissionais vinculados a esta barbearia podem acessar o portal do barbeiro.",
  isolamento_barbeiro_bloqueado:
    "Permissão negada: portal restrito aos barbeiros desta barbearia.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; slug?: string; next?: string }>;
}) {
  const params = await searchParams;
  const safeNext =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "";
  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] || "Faça login com um perfil autorizado."
    : null;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Início
          </Link>
          <div className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-amber-400" />
            <span className="font-extrabold">
              barber<span className="text-amber-400">GESTOR</span>
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold">Proteção RBAC / Multi-Tenant</p>
              <p className="text-xs text-amber-100/90">{errorMessage}</p>
            </div>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Login Tradicional */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 lg:col-span-5">
            <h1 className="text-2xl font-bold">Entrar com Credenciais</h1>
            <p className="mt-1 text-xs text-slate-400">
              Autenticação unificada JWT com redirecionamento automático para o seu
              nível de permissão.
            </p>
            <div className="mt-6">
              <LoginForm
                nextPath={safeNext}
                defaultEmail={
                  params.slug === "corte-urbano"
                    ? "dono@corteurbano.com.br"
                    : "dono@barbeariavintage.com.br"
                }
              />
            </div>
          </div>

          {/* Atalho Dev Quick-Login para os 4 Perfis */}
          <div className="rounded-3xl border border-amber-500/25 bg-slate-900/80 p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Ambiente Demo / Dev
                </span>
                <h2 className="mt-2 text-xl font-bold">
                  Login Rápido em 1 Clique (4 Perfis RBAC)
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Alterne instantaneamente entre o Dono do SaaS e as 2 barbearias
                  isoladas para testar permissões e White-Label.
                </p>
              </div>
            </div>

            {/* 1. Super Admin */}
            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Nível 1 — Gestão Global do SaaS
              </p>
              <form action="/api/auth/quick-switch" method="POST">
                <input
                  type="hidden"
                  name="email"
                  value="superadmin@barbersaas.com.br"
                />
                <input type="hidden" name="redirectTo" value="/super-admin" />
                <button
                  type="submit"
                  className="flex w-full items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left transition hover:bg-amber-500/20"
                >
                  <div className="flex items-center gap-3">
                    <Crown className="h-5 w-5 text-amber-400" />
                    <div>
                      <p className="text-sm font-bold text-white">
                        Super Admin — Carlos Mendes
                      </p>
                      <p className="text-xs text-slate-300">
                        MRR, gestão de tenants, planos e feature flags (/super-admin)
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950">
                    Entrar
                  </span>
                </button>
              </form>
            </div>

            {/* 2. Barbearia Vintage vs Corte Urbano */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {/* Coluna Vintage */}
              <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0B09] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                  Barbearia Vintage 1920 (Escuro/Ouro)
                </p>
                <div className="mt-3 space-y-2">
                  {[
                    {
                      role: "Admin da Loja",
                      email: "dono@barbeariavintage.com.br",
                      to:
                        safeNext &&
                        safeNext.startsWith("/barbearia-vintage/admin")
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
                      role: "Cliente Final (Gabriel)",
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
                          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#171512] px-3 py-2.5 text-left text-xs transition hover:border-[#D4AF37]/60"
                        >
                          <span className="flex items-center gap-2 font-medium text-stone-100">
                            <Icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                            {item.role}
                          </span>
                          <span className="text-[11px] font-semibold text-[#D4AF37]">
                            Acessar →
                          </span>
                        </button>
                      </form>
                    );
                  })}
                </div>
              </div>

              {/* Coluna Corte Urbano */}
              <div className="rounded-2xl border border-blue-500/30 bg-slate-100 p-4 text-slate-900">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Corte Urbano Studio (Claro/Minimal)
                </p>
                <div className="mt-3 space-y-2">
                  {[
                    {
                      role: "Admin da Loja",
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
                      role: "Cliente Final (Pedro)",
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
                          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs shadow-sm transition hover:border-blue-500"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-900">
                            <Icon className="h-3.5 w-3.5 text-blue-600" />
                            {item.role}
                          </span>
                          <span className="text-[11px] font-semibold text-blue-600">
                            Acessar →
                          </span>
                        </button>
                      </form>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
