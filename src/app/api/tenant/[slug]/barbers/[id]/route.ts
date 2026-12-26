import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { barbers, appointments } from "@/lib/db/schema";

const updateBarberSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do profissional.").max(120).optional(),
  specialty: z.string().trim().min(2).max(160).optional(),
  bio: z.string().trim().max(400).optional(),
  avatarUrl: z.string().optional(),
  commissionType: z.enum(["PERCENT", "FIXED"]).optional(),
  commissionValue: z.number().int().min(0).max(500000).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    const auth = await authorizeTenantAdminApi(slug);
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const parsed = updateBarberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    if (
      parsed.data.commissionType === "PERCENT" &&
      typeof parsed.data.commissionValue === "number" &&
      parsed.data.commissionValue > 100
    ) {
      return NextResponse.json(
        { error: "A comissão percentual deve estar entre 0% e 100%." },
        { status: 400 }
      );
    }

    const updated = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .update(barbers)
        .set(parsed.data)
        .where(eq(barbers.id, id))
        .returning();
      return row;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Profissional não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true, barber: updated });
  } catch (error) {
    console.error("Erro ao atualizar profissional:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar o profissional." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    const auth = await authorizeTenantAdminApi(slug);
    if ("error" in auth) return auth.error;

    const outcome = await withTenantContext(auth.tenant.id, async (tx) => {
      const linked = await tx
        .select({ id: appointments.id })
        .from(appointments)
        .where(eq(appointments.barberId, id))
        .limit(1);

      if (linked.length > 0) {
        return { hasHistory: true as const };
      }

      const [row] = await tx
        .delete(barbers)
        .where(eq(barbers.id, id))
        .returning();

      return { hasHistory: false as const, deleted: Boolean(row) };
    });

    if (outcome.hasHistory) {
      return NextResponse.json(
        {
          error:
            "Este profissional possui histórico de agendamentos. Para preservar o caixa e comissões, desative-o em vez de excluir.",
        },
        { status: 409 }
      );
    }

    if (!outcome.deleted) {
      return NextResponse.json(
        { error: "Profissional não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao excluir profissional:", error);
    return NextResponse.json(
      { error: "Não foi possível excluir o profissional." },
      { status: 500 }
    );
  }
}
