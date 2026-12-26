import { and, desc, eq, gte, ne } from "drizzle-orm";
import { withSuperAdminContext, withTenantContext } from "@/lib/db/tenant-context";
import {
  tenants,
  tenantSettings,
  saasPlans,
  services,
  barbers,
  products,
  appointments,
  appointmentItems,
  scheduleBlocks,
  clubPlans,
  clubSubscriptions,
  commissions,
  financialTransactions,
  users,
} from "@/lib/db/schema";
import { calculateAvailableSlots } from "@/lib/availability/engine";

export async function getTenantBySlug(slug: string) {
  if (!slug || slug.includes(".")) {
    return null;
  }

  return withSuperAdminContext(async (tx) => {
    const [row] = await tx
      .select({
        tenant: tenants,
        plan: saasPlans,
      })
      .from(tenants)
      .innerJoin(saasPlans, eq(tenants.saasPlanId, saasPlans.id))
      .where(eq(tenants.slug, slug))
      .limit(1);

    if (!row) return null;

    const [settings] = await tx
      .select()
      .from(tenantSettings)
      .where(eq(tenantSettings.tenantId, row.tenant.id))
      .limit(1);

    return {
      tenant: row.tenant,
      plan: row.plan,
      settings,
    };
  });
}

function getSaoPauloDateStr(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export async function getTenantStorefrontData(tenantId: string) {
  return withTenantContext(tenantId, async (tx) => {
    const [settingsRow] = await tx
      .select()
      .from(tenantSettings)
      .where(eq(tenantSettings.tenantId, tenantId))
      .limit(1);
    const tenantServices = await tx.select().from(services);
    const tenantBarbers = await tx.select().from(barbers);
    const tenantProducts = await tx.select().from(products);
    const tenantClubs = await tx.select().from(clubPlans);

    const activeServices = tenantServices.filter((s) => s.active);
    const activeBarbers = tenantBarbers.filter((b) => b.active);
    const activeProducts = tenantProducts.filter((p) => p.active);
    const activeClubs = tenantClubs.filter((c) => c.active);

    // Calcula o próximo horário livre real de cada barbeiro (hoje ou próximos 3 dias)
    const nextSlotByBarber: Record<string, string> = {};
    if (settingsRow && activeBarbers.length > 0) {
      const now = new Date();
      const upcomingAppointments = await tx
        .select()
        .from(appointments)
        .where(
          and(
            gte(appointments.startAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)),
            ne(appointments.status, "CANCELED")
          )
        );
      const upcomingBlocks = await tx
        .select()
        .from(scheduleBlocks)
        .where(gte(scheduleBlocks.endAt, now));

      const baseDuration = activeServices[0]?.durationMin || settingsRow.slotIntervalMin || 30;
      const dayLabels = ["Hoje", "Amanhã"];
      const weekdayShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

      for (const barber of activeBarbers) {
        for (let offset = 0; offset < 5; offset++) {
          const dateStr = getSaoPauloDateStr(offset);
          const result = calculateAvailableSlots({
            dateStr,
            durationMin: baseDuration,
            slotIntervalMin: settingsRow.slotIntervalMin,
            minAdvanceHours: settingsRow.minAdvanceHours,
            vipSlotEnabled: settingsRow.vipSlotEnabled,
            vipSlotMarkupPercent: settingsRow.vipSlotMarkupPercent,
            tenantOpeningHours: settingsRow.openingHours,
            barbers: [
              {
                id: barber.id,
                name: barber.name,
                workingHours: barber.workingHours,
              },
            ],
            requestedBarberId: barber.id,
            appointments: upcomingAppointments.map((a) => ({
              barberId: a.barberId,
              startAt: new Date(a.startAt),
              endAt: new Date(a.endAt),
            })),
            blocks: upcomingBlocks.map((blk) => ({
              barberId: blk.barberId,
              startAt: new Date(blk.startAt),
              endAt: new Date(blk.endAt),
            })),
            now,
          });

          if (result.open && result.slots.length > 0) {
            const ref = new Date(`${dateStr}T12:00:00-03:00`);
            const prefix =
              offset < 2 ? dayLabels[offset] : weekdayShort[ref.getUTCDay()];
            nextSlotByBarber[barber.id] = `${prefix} às ${result.slots[0].time}`;
            break;
          }
        }
      }
    }

    return {
      services: activeServices,
      barbers: activeBarbers,
      products: activeProducts,
      clubPlans: activeClubs,
      nextSlotByBarber,
    };
  });
}

export async function getTenantOperationalOverview(tenantId: string) {
  return withTenantContext(tenantId, async (tx) => {
    const tenantAppointments = await tx
      .select()
      .from(appointments)
      .orderBy(desc(appointments.startAt));
    const tenantItems = await tx.select().from(appointmentItems);
    const tenantBarbers = await tx.select().from(barbers);
    const tenantServices = await tx.select().from(services);
    const tenantProducts = await tx.select().from(products);
    const tenantClubPlans = await tx.select().from(clubPlans);
    const tenantClubSubs = await tx.select().from(clubSubscriptions);
    const tenantTransactions = await tx
      .select()
      .from(financialTransactions)
      .orderBy(desc(financialTransactions.occurredAt));
    const tenantCommissions = await tx
      .select()
      .from(commissions)
      .orderBy(desc(commissions.createdAt));
    const tenantUsers = await tx.select().from(users);

    return {
      appointments: tenantAppointments,
      appointmentItems: tenantItems,
      barbers: tenantBarbers,
      services: tenantServices,
      products: tenantProducts,
      clubPlans: tenantClubPlans,
      clubSubscriptions: tenantClubSubs,
      transactions: tenantTransactions,
      commissions: tenantCommissions,
      clients: tenantUsers.filter((u) => u.role === "CLIENT"),
    };
  });
}
