import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  Scissors,
  Users,
  Wallet,
  ShieldCheck,
  Palette,
} from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireTenantAdmin } from "@/lib/auth/guards";
import {
  getTenantBySlug,
  getTenantOperationalOverview,
} from "@/lib/tenants/queries";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatWhatsAppBR,
  formatAppointmentStatusPT,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function TenantAdminDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await requireTenantAdmin(slug);

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) notFound();

  const { tenant, plan, settings } = resolved;
  const overview = await getTenantOperationalOverview(tenant.id);

  const totalRevenueCents = overview.transactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amountCents, 0);

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900">
      <AdminNav
        slug={tenant.slug}
        tenantName={tenant.name}
        planName={plan.name}
        managerName={session.name}
        primaryColor={settings.primaryColor}
        themeMode={settings.themeMode}
        activeTab="overview"
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Banner Isolamento RLS + Atalho Estúdio White-Label */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-900">
          <span className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Contexto RLS Ativo: exibindo exclusivamente dados do tenant{" "}
            <code>{tenant.slug}</code>.
          </span>
          <Link
            href={`/${tenant.slug}/admin/personalizacao`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white hover:bg-emerald-800"
          >
            <Palette className="h-3.5 w-3.5" />
            Personalizar Vitrine White-Label
          </Link>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Receita Registrada
              </CardTitle>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">
                {formatCurrencyBRL(totalRevenueCents)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {overview.transactions.length} lançamento(s) no caixa
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Agendamentos
              </CardTitle>
              <Calendar className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">
                {overview.appointments.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Agenda operacional da unidade
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Equipe de Barbeiros
              </CardTitle>
              <Scissors className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">
                {overview.barbers.length} /{" "}
                {plan.maxBarbers >= 999 ? "∞" : plan.maxBarbers}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Limite do plano {plan.name}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Clientes no CRM
              </CardTitle>
              <Users className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">
                {overview.clients.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {overview.services.length} serviços ativos no catálogo
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Agenda & Equipe */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Agenda da Loja</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {overview.appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{appt.clientName}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTimeBR(appt.startAt)} •{" "}
                      {formatWhatsAppBR(appt.clientWhatsapp)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">
                      {formatCurrencyBRL(appt.totalPriceCents)}
                    </p>
                    <Badge
                      variant={
                        appt.status === "COMPLETED"
                          ? "success"
                          : appt.status === "CANCELED" ||
                            appt.status === "NO_SHOW"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {formatAppointmentStatusPT(appt.status)}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Equipe & Regras de Comissão</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {overview.barbers.map((barber) => (
                <div
                  key={barber.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{barber.name}</p>
                    <p className="text-xs text-slate-500">{barber.specialty}</p>
                  </div>
                  <Badge variant="outline">
                    Comissão:{" "}
                    {barber.commissionType === "PERCENT"
                      ? `${barber.commissionValue}%`
                      : formatCurrencyBRL(barber.commissionValue)}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
