import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  Crown,
  Building2,
  TrendingUp,
  CheckCircle2,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { tenants, saasPlans, tenantSettings } from "@/lib/db/schema";
import {
  formatCurrencyBRL,
  formatCpfCnpj,
  formatDateBR,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await requireSuperAdmin();

  const { allTenants, allPlans } = await withSuperAdminContext(async (tx) => {
    const rows = await tx
      .select({
        tenant: tenants,
        plan: saasPlans,
        settings: tenantSettings,
      })
      .from(tenants)
      .innerJoin(saasPlans, eq(tenants.saasPlanId, saasPlans.id))
      .innerJoin(tenantSettings, eq(tenants.id, tenantSettings.tenantId));

    const plansList = await tx.select().from(saasPlans);
    return { allTenants: rows, allPlans: plansList };
  });

  const activeTenants = allTenants.filter((t) => t.tenant.status === "ACTIVE");
  const mrrCents = activeTenants.reduce((acc, t) => acc + t.plan.priceCents, 0);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">
                Painel Super Admin • BarberSaaS
              </h1>
              <p className="text-xs text-slate-400">
                Logado como {session.name} ({session.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              Landing do SaaS
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500/20 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Métricas Globais */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                MRR (Receita Recorrente Mensal)
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-slate-900">
                {formatCurrencyBRL(mrrCents)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Soma das assinaturas ativas do SaaS
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Barbearias Ativas (Tenants)
              </CardTitle>
              <Building2 className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-slate-900">
                {activeTenants.length} / {allTenants.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Isoladas via PostgreSQL RLS
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Planos Comerciais Ativos
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-slate-900">
                {allPlans.length} Planos
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Starter, Pro e Premium White-Label
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Tenants */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Barbearias Cadastradas na Plataforma</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="pb-3 pr-4">Barbearia / Slug</th>
                    <th className="pb-3 pr-4">CNPJ</th>
                    <th className="pb-3 pr-4">Plano SaaS</th>
                    <th className="pb-3 pr-4">Identidade Visual</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Criada em</th>
                    <th className="pb-3 text-right">Acessos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allTenants.map(({ tenant, plan, settings }) => (
                    <tr key={tenant.id}>
                      <td className="py-4 pr-4">
                        <p className="font-bold text-slate-900">{tenant.name}</p>
                        <p className="text-xs text-slate-500">/{tenant.slug}</p>
                      </td>
                      <td className="py-4 pr-4 text-xs text-slate-600">
                        {formatCpfCnpj(tenant.documentCpfCnpj)}
                      </td>
                      <td className="py-4 pr-4">
                        <Badge variant="secondary">
                          {plan.name} ({formatCurrencyBRL(plan.priceCents)})
                        </Badge>
                      </td>
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className="h-4 w-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: settings.primaryColor }}
                          />
                          <span className="capitalize">{settings.themeMode}</span>
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <Badge
                          variant={
                            tenant.status === "ACTIVE" ? "success" : "destructive"
                          }
                        >
                          {tenant.status === "ACTIVE" ? "Ativa" : tenant.status}
                        </Badge>
                      </td>
                      <td className="py-4 pr-4 text-xs text-slate-500">
                        {formatDateBR(tenant.createdAt)}
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/${tenant.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                          >
                            Vitrine
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          <Link
                            href={`/${tenant.slug}/admin`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            Admin
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
