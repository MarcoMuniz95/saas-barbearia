import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-nav";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { requireTenantAdmin } from "@/lib/auth/guards";
import {
  getTenantBySlug,
  getTenantOperationalOverview,
} from "@/lib/tenants/queries";

export const dynamic = "force-dynamic";

export default async function TenantAdminDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const session = await requireTenantAdmin(slug);

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) notFound();

  const { tenant, plan, settings } = resolved;
  const overview = await getTenantOperationalOverview(tenant.id);

  const totalRevenueCents = overview.transactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amountCents, 0);

  const barberMap = new Map(overview.barbers.map((b) => [b.id, b]));
  const nowMs = Date.now();

  const enrichedAppointments = overview.appointments.map((appt) => {
    const barber = barberMap.get(appt.barberId);
    const items = overview.appointmentItems.filter(
      (i) => i.appointmentId === appt.id
    );
    return {
      id: appt.id,
      barberId: appt.barberId,
      barberName: barber?.name || "Profissional",
      barberAvatar: barber?.avatarUrl || "",
      clientName: appt.clientName,
      clientWhatsapp: appt.clientWhatsapp,
      startAt: new Date(appt.startAt).toISOString(),
      endAt: new Date(appt.endAt).toISOString(),
      totalDurationMin: appt.totalDurationMin,
      totalPriceCents: appt.totalPriceCents,
      status: appt.status,
      paymentMethod: appt.paymentMethod,
      isVipSlot: appt.isVipSlot,
      prepaidStatus: appt.prepaidStatus,
      notes: appt.notes,
      serviceNames: items
        .filter((i) => i.itemType === "SERVICE")
        .map((i) => i.nameSnapshot),
      productNames: items
        .filter((i) => i.itemType === "PRODUCT")
        .map((i) => i.nameSnapshot),
    };
  });

  const inactiveClients = overview.clients
    .filter((c) => c.lastVisitAt)
    .map((c) => {
      const days = Math.floor(
        (nowMs - new Date(c.lastVisitAt!).getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        id: c.id,
        name: c.name,
        whatsapp: c.whatsapp,
        daysSinceVisit: days,
      };
    })
    .filter((c) => c.daysSinceVisit >= 30);

  const activeClubMembersCount = overview.clubSubscriptions.filter(
    (s) => s.status === "ACTIVE"
  ).length;

  const initialTab =
    query.tab === "catalogo"
      ? "catalogo"
      : query.tab === "resumo"
      ? "resumo"
      : "agenda";

  return (
    <AdminShell
      slug={tenant.slug}
      tenantName={tenant.name}
      planName={plan.name}
      managerName={session.name}
      primaryColor={settings.primaryColor}
      themeMode={settings.themeMode}
      activeTab={initialTab === "catalogo" ? "catalogo" : "overview"}
    >
      <AdminDashboardClient
        slug={tenant.slug}
        tenantName={tenant.name}
        planName={plan.name}
        maxBarbers={plan.maxBarbers}
        initialTab={initialTab}
        appointments={enrichedAppointments}
        barbers={overview.barbers.map((b) => ({
          id: b.id,
          name: b.name,
          specialty: b.specialty,
          bio: b.bio,
          avatarUrl: b.avatarUrl,
          commissionType: b.commissionType,
          commissionValue: b.commissionValue,
          active: b.active,
        }))}
        services={overview.services.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          category: s.category,
          priceCents: s.priceCents,
          durationMin: s.durationMin,
          isCombo: s.isCombo,
          featured: s.featured,
          active: s.active,
        }))}
        products={overview.products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          stockQty: p.stockQty,
          commissionPercent: p.commissionPercent,
          imageUrl: p.imageUrl,
          active: p.active,
        }))}
        inactiveClients={inactiveClients}
        totalRevenueCents={totalRevenueCents}
        transactionsCount={overview.transactions.length}
        totalClientsCount={overview.clients.length}
        activeClubMembersCount={activeClubMembersCount}
      />
    </AdminShell>
  );
}
