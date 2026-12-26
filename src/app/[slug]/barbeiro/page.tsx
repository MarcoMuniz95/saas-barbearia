import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { Scissors, Calendar, DollarSign, LogOut, Lock } from "lucide-react";
import { requireBarberOrAdmin } from "@/lib/auth/guards";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import { barbers, appointments, commissions } from "@/lib/db/schema";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatWhatsAppBR,
  formatAppointmentStatusPT,
  formatCommissionStatusPT,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function BarberPortalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await requireBarberOrAdmin(slug);

  const resolved = await getTenantBySlug(slug);
  if (!resolved) notFound();
  const { tenant } = resolved;

  const barberData = await withTenantContext(tenant.id, async (tx) => {
    const allBarbers = await tx.select().from(barbers);
    const currentBarber =
      allBarbers.find((b) => b.userId === session.userId) || allBarbers[0];

    if (!currentBarber) {
      return { barber: null, myAppointments: [], myCommissions: [] };
    }

    const myAppointments = await tx
      .select()
      .from(appointments)
      .where(eq(appointments.barberId, currentBarber.id));

    const myCommissions = await tx
      .select()
      .from(commissions)
      .where(eq(commissions.barberId, currentBarber.id));

    return {
      barber: currentBarber,
      myAppointments,
      myCommissions,
    };
  });

  const totalCommissionCents = barberData.myCommissions.reduce(
    (acc, c) => acc + c.commissionAmountCents,
    0
  );

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900">
      <header className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">
                Portal do Barbeiro • {tenant.name}
              </h1>
              <p className="text-xs text-slate-400">
                Profissional: {barberData.barber?.name || session.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/${tenant.slug}`}
              className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              Vitrine
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <Lock className="h-4 w-4 text-amber-600" />
          Visão restrita RBAC: você visualiza apenas sua própria agenda, clientes
          atendidos e extrato de comissões.
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Meus Atendimentos Hoje
              </CardTitle>
              <Calendar className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">
                {barberData.myAppointments.length}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-500">
                Minhas Comissões Acumuladas
              </CardTitle>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-emerald-700">
                {formatCurrencyBRL(totalCommissionCents)}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Minha Agenda Individual</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {barberData.myAppointments.map((appt) => (
              <div
                key={appt.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
              >
                <div>
                  <p className="font-bold">{appt.clientName}</p>
                  <p className="text-xs text-slate-500">
                    {formatDateTimeBR(appt.startAt)} •{" "}
                    {formatWhatsAppBR(appt.clientWhatsapp)}
                  </p>
                </div>
                <Badge
                  variant={
                    appt.status === "COMPLETED"
                      ? "success"
                      : appt.status === "CANCELED" || appt.status === "NO_SHOW"
                      ? "destructive"
                      : "secondary"
                  }
                >
                  {formatAppointmentStatusPT(appt.status)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Extrato de Comissões</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {barberData.myCommissions.map((comm) => (
              <div
                key={comm.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
              >
                <div>
                  <p className="font-bold">{comm.ruleSnapshot}</p>
                  <p className="text-xs text-slate-500">
                    Valor bruto do atendimento:{" "}
                    {formatCurrencyBRL(comm.grossAmountCents)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-emerald-700">
                    + {formatCurrencyBRL(comm.commissionAmountCents)}
                  </p>
                  <Badge variant={comm.status === "PAID" ? "success" : "warning"}>
                    {formatCommissionStatusPT(comm.status)}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
