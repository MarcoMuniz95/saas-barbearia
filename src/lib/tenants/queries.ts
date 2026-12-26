import { eq } from "drizzle-orm";
import { withSuperAdminContext, withTenantContext } from "@/lib/db/tenant-context";
import {
  tenants,
  tenantSettings,
  saasPlans,
  services,
  barbers,
  products,
  appointments,
  clubPlans,
  commissions,
  financialTransactions,
  users,
} from "@/lib/db/schema";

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

export async function getTenantStorefrontData(tenantId: string) {
  // Executa dentro de withTenantContext: o PostgreSQL RLS garante que somente registros deste tenant sejam retornados
  return withTenantContext(tenantId, async (tx) => {
    const tenantServices = await tx.select().from(services);
    const tenantBarbers = await tx.select().from(barbers);
    const tenantProducts = await tx.select().from(products);
    const tenantClubs = await tx.select().from(clubPlans);

    return {
      services: tenantServices.filter((s) => s.active),
      barbers: tenantBarbers.filter((b) => b.active),
      products: tenantProducts.filter((p) => p.active),
      clubPlans: tenantClubs.filter((c) => c.active),
    };
  });
}

export async function getTenantOperationalOverview(tenantId: string) {
  return withTenantContext(tenantId, async (tx) => {
    const tenantAppointments = await tx.select().from(appointments);
    const tenantBarbers = await tx.select().from(barbers);
    const tenantServices = await tx.select().from(services);
    const tenantTransactions = await tx.select().from(financialTransactions);
    const tenantCommissions = await tx.select().from(commissions);
    const tenantUsers = await tx.select().from(users);

    return {
      appointments: tenantAppointments,
      barbers: tenantBarbers,
      services: tenantServices,
      transactions: tenantTransactions,
      commissions: tenantCommissions,
      clients: tenantUsers.filter((u) => u.role === "CLIENT"),
    };
  });
}
