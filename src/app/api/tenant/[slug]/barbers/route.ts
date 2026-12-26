import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { barbers } from "@/lib/db/schema";

const createBarberSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do profissional.").max(120),
  specialty: z.string().trim().min(2, "Informe a especialidade.").max(160),
  bio: z.string().trim().max(400).optional().default(""),
  avatarUrl: z.string().optional().default(""),
  commissionType: z.enum(["PERCENT", "FIXED"]).default("PERCENT"),
  commissionValue: z.number().int().min(0).max(500000),
  active: z.boolean().optional().default(true),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const auth = await authorizeTenantAdminApi(slug);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = createBarberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    if (
      parsed.data.commissionType === "PERCENT" &&
      parsed.data.commissionValue > 100
    ) {
      return NextResponse.json(
        { error: "A comissão percentual deve estar entre 0% e 100%." },
        { status: 400 }
      );
    }

    const result = await withTenantContext(auth.tenant.id, async (tx) => {
      const existing = await tx.select().from(barbers);
      const activeCount = existing.filter((b) => b.active).length;

      if (
        parsed.data.active &&
        auth.plan.maxBarbers < 999 &&
        activeCount >= auth.plan.maxBarbers
      ) {
        return {
          limitReached: true as const,
        };
      }

      const [row] = await tx
        .insert(barbers)
        .values({
          tenantId: auth.tenant.id,
          userId: null,
          name: parsed.data.name,
          specialty: parsed.data.specialty,
          bio: parsed.data.bio,
          avatarUrl: parsed.data.avatarUrl,
          commissionType: parsed.data.commissionType,
          commissionValue: parsed.data.commissionValue,
          workingHours: auth.settings.openingHours,
          active: parsed.data.active,
        })
        .returning();

      return { limitReached: false as const, barber: row };
    });

    if (result.limitReached) {
      return NextResponse.json(
        {
          error: `Seu plano ${auth.plan.name} permite até ${auth.plan.maxBarbers} profissionais ativos. Desative um profissional ou faça upgrade de plano.`,
        },
        { status: 403 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json(
      { ok: true, barber: result.barber },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao cadastrar profissional:", error);
    return NextResponse.json(
      { error: "Não foi possível cadastrar o profissional." },
      { status: 500 }
    );
  }
}
