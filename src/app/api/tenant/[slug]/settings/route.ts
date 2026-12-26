import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getTenantBySlug } from "@/lib/tenants/queries";
import {
  withSuperAdminContext,
  withTenantContext,
} from "@/lib/db/tenant-context";
import {
  tenants,
  tenantSettings,
  barbers,
  type WeeklySchedule,
} from "@/lib/db/schema";

const normalizeHHMM = (fallback: string) =>
  z
    .string()
    .transform((v) => (v && v.length >= 5 ? v.slice(0, 5) : fallback))
    .refine((v) => /^\d{2}:\d{2}$/.test(v), "Horário inválido.");

const dayScheduleSchema = z.object({
  enabled: z.boolean(),
  open: normalizeHHMM("09:00"),
  close: normalizeHHMM("19:00"),
  breakStart: z.string().optional(),
  breakEnd: z.string().optional(),
});

const updateSettingsSchema = z.object({
  tenantName: z.string().min(2, "O nome da barbearia é obrigatório."),
  logoUrl: z.string().default(""),
  faviconUrl: z.string().default(""),
  bannerUrl: z.string().default(""),
  themeMode: z.enum(["dark", "light"]),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor primária inválida."),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Cor secundária inválida."),
  bgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor de fundo inválida."),
  surfaceColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Cor de superfície inválida."),
  textColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor de texto inválida."),
  fontPreset: z.enum(["vintage", "modern", "minimal"]),
  slogan: z.string().default(""),
  address: z.string().default(""),
  googleMapsUrl: z.string().default(""),
  whatsapp: z.string().default(""),
  instagram: z.string().default(""),
  openingHours: z.record(z.string(), dayScheduleSchema),
  slotIntervalMin: z
    .number()
    .refine((v) => [15, 30, 45, 60].includes(v), "Intervalo inválido."),
  minAdvanceHours: z.number().int().min(0).max(72),
  cancelPolicyHours: z.number().int().min(0).max(72),
  requireFullRegistration: z.boolean(),
  requireDeposit: z.boolean(),
  depositPercent: z.number().int().min(0).max(100),
  onlineDiscountPercent: z.number().int().min(0).max(50),
  noShowRetentionPercent: z.number().int().min(0).max(100),
  vipSlotEnabled: z.boolean(),
  vipSlotMarkupPercent: z.number().int().min(0).max(100),
  upsellEnabled: z.boolean(),
  showSubscriptionClub: z.boolean(),
  showProducts: z.boolean(),
  showLoyaltyCard: z.boolean(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const isAllowed =
      session.role === "SUPER_ADMIN" ||
      (session.role === "TENANT_ADMIN" && session.tenantSlug === slug);

    if (!isAllowed) {
      return NextResponse.json(
        { error: "Isolamento Multi-Tenant: sem permissão para alterar esta loja." },
        { status: 403 }
      );
    }

    const resolved = await getTenantBySlug(slug);
    if (!resolved) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const tenantId = resolved.tenant.id;

    // Atualiza nome comercial na tabela mestre tenants (escopo estrito ao tenantId)
    await withSuperAdminContext(async (tx) => {
      await tx
        .update(tenants)
        .set({ name: data.tenantName.trim() })
        .where(eq(tenants.id, tenantId));
    });

    // Atualiza configurações White-Label dentro do contexto RLS do Tenant
    await withTenantContext(tenantId, async (tx) => {
      await tx
        .update(tenantSettings)
        .set({
          logoUrl: data.logoUrl,
          faviconUrl: data.faviconUrl,
          bannerUrl: data.bannerUrl,
          themeMode: data.themeMode,
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor,
          bgColor: data.bgColor,
          surfaceColor: data.surfaceColor,
          textColor: data.textColor,
          fontPreset: data.fontPreset,
          slogan: data.slogan,
          address: data.address,
          googleMapsUrl: data.googleMapsUrl,
          whatsapp: data.whatsapp.replace(/\D/g, ""),
          instagram: data.instagram,
          openingHours: data.openingHours as WeeklySchedule,
          slotIntervalMin: data.slotIntervalMin,
          minAdvanceHours: data.minAdvanceHours,
          cancelPolicyHours: data.cancelPolicyHours,
          requireFullRegistration: data.requireFullRegistration,
          requireDeposit: data.requireDeposit,
          depositPercent: data.depositPercent,
          onlineDiscountPercent: data.onlineDiscountPercent,
          noShowRetentionPercent: data.noShowRetentionPercent,
          vipSlotEnabled: data.vipSlotEnabled,
          vipSlotMarkupPercent: data.vipSlotMarkupPercent,
          upsellEnabled: data.upsellEnabled,
          showSubscriptionClub: data.showSubscriptionClub,
          showProducts: data.showProducts,
          showLoyaltyCard: data.showLoyaltyCard,
          updatedAt: new Date(),
        })
        .where(eq(tenantSettings.tenantId, tenantId));

      // Sincroniza expediente base da equipe com o novo horário de funcionamento da loja
      // (preservando intervalos individuais de almoço/pausa)
      const shopSchedule = data.openingHours as WeeklySchedule;
      const tenantBarbers = await tx.select().from(barbers);
      for (const barber of tenantBarbers) {
        const mergedSchedule: WeeklySchedule = { ...shopSchedule };
        for (const dayKey of Object.keys(shopSchedule)) {
          const prevDay = barber.workingHours?.[dayKey];
          mergedSchedule[dayKey] = {
            ...shopSchedule[dayKey],
            ...(prevDay?.breakStart ? { breakStart: prevDay.breakStart } : {}),
            ...(prevDay?.breakEnd ? { breakEnd: prevDay.breakEnd } : {}),
          };
        }
        await tx
          .update(barbers)
          .set({ workingHours: mergedSchedule })
          .where(eq(barbers.id, barber.id));
      }
    });

    revalidatePath("/");
    revalidatePath(`/${slug}`, "layout");

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao salvar personalização:", error);
    return NextResponse.json(
      { error: "Erro interno ao salvar personalização." },
      { status: 500 }
    );
  }
}
