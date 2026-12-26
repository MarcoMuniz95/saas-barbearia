import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Scissors, LogOut, ExternalLink } from "lucide-react";
import { requireBarberOrAdmin } from "@/lib/auth/guards";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import {
  barbers,
  appointments,
  appointmentItems,
  commissions,
} from "@/lib/db/schema";
import { BarberPortalClient } from "@/components/barber/barber-portal-client";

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
      .where(eq(appointments.barberId, currentBarber.id))
      .orderBy(desc(appointments.startAt));

    const allItems = await tx.select().from(appointmentItems);

    const myCommissions = await tx
      .select()
      .from(commissions)
      .where(eq(commissions.barberId, currentBarber.id))
      .orderBy(desc(commissions.createdAt));

    return {
      barber: currentBarber,
      myAppointments: myAppointments.map((a) => ({
        id: a.id,
        clientName: a.clientName,
        clientWhatsapp: a.clientWhatsapp,
        startAt: new Date(a.startAt).toISOString(),
        endAt: new Date(a.endAt).toISOString(),
        totalDurationMin: a.totalDurationMin,
        totalPriceCents: a.totalPriceCents,
        status: a.status,
        serviceNames: allItems
          .filter((i) => i.appointmentId === a.id && i.itemType === "SERVICE")
          .map((i) => i.nameSnapshot),
      })),
      myCommissions: myCommissions.map((c) => ({
        id: c.id,
        ruleSnapshot: c.ruleSnapshot,
        grossAmountCents: c.grossAmountCents,
        commissionAmountCents: c.commissionAmountCents,
        status: c.status,
        createdAt: new Date(c.createdAt).toISOString(),
      })),
    };
  });

  return (
    <div className="min-h-screen bg-[#F7F6F2] font-sans text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {barberData.barber?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barberData.barber.avatarUrl}
                alt={barberData.barber.name}
                className="h-10 w-10 rounded-full object-cover object-top ring-1 ring-stone-200"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-950 text-amber-400">
                <Scissors className="h-5 w-5" />
              </div>
            )}
            <div>
              <h1 className="text-sm font-semibold text-stone-950 sm:text-base">
                {barberData.barber?.name || session.name}
              </h1>
              <p className="text-xs text-stone-500">
                Portal do Profissional · {tenant.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/${tenant.slug}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              Vitrine
              <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-semibold text-stone-700 transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <BarberPortalClient
          slug={tenant.slug}
          tenantName={tenant.name}
          appointments={barberData.myAppointments}
          commissions={barberData.myCommissions}
        />
      </main>
    </div>
  );
}
