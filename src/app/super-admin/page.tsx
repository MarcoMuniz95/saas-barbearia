import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  Crown,
  Building2,
  TrendingUp,
  CheckCircle2,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { tenants, saasPlans, tenantSettings } from "@/lib/db/schema";
import { formatCurrencyBRL } from "@/lib/formatters/br";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SuperAdminClient } from "@/components/super-admin/super-admin-client";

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
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-950 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-stone-950">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold sm:text-base">
                barber<span className="text-amber-400">GESTOR</span> · Gestão
                Global
              </h1>
              <p className="text-xs text-stone-400">
                {session.name} ({session.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 px-3 text-xs font-medium text-stone-200 transition hover:bg-white/10"
            >
              Site Principal
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-red-500/20 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-stone-950">
            Visão Executiva da Rede
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Receita recorrente mensal, planos ativos e saúde operacional das
            barbearias assinantes.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-stone-500">
                MRR (Receita Recorrente Mensal)
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-stone-950">
                {formatCurrencyBRL(mrrCents)}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Assinaturas ativas no ciclo atual
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-stone-500">
                Barbearias Ativas
              </CardTitle>
              <Building2 className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-stone-950">
                {activeTenants.length} / {allTenants.length}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Operando com vitrine exclusiva
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-stone-500">
                Planos Comerciais
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-stone-700" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums text-stone-950">
                {allPlans.length} Planos
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Starter, Pro e Premium White-Label
              </p>
            </CardContent>
          </Card>
        </div>

        <SuperAdminClient
          tenants={allTenants.map(({ tenant, plan, settings }) => ({
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            documentCpfCnpj: tenant.documentCpfCnpj,
            status: tenant.status,
            createdAt: new Date(tenant.createdAt).toISOString(),
            planName: plan.name,
            planPriceCents: plan.priceCents,
            primaryColor: settings.primaryColor,
            themeMode: settings.themeMode,
          }))}
        />
      </main>
    </div>
  );
}
