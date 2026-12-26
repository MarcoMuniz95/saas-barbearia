import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { services } from "@/lib/db/schema";

const updateServiceSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(120).optional(),
  description: z.string().trim().max(400).optional(),
  category: z.string().trim().min(2, "Informe a categoria.").max(60).optional(),
  priceCents: z.number().int().min(100, "Informe um preço válido.").optional(),
  durationMin: z.number().int().min(10).max(360).optional(),
  isCombo: z.boolean().optional(),
  featured: z.boolean().optional(),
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
    const parsed = updateServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const updated = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .update(services)
        .set(parsed.data)
        .where(eq(services.id, id))
        .returning();
      return row;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Serviço não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);
    revalidatePath(`/${slug}/admin/personalizacao`);

    return NextResponse.json({ ok: true, service: updated });
  } catch (error) {
    console.error("Erro ao atualizar serviço:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar o serviço." },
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

    const deleted = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .delete(services)
        .where(eq(services.id, id))
        .returning();
      return row;
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Serviço não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);
    revalidatePath(`/${slug}/admin/personalizacao`);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao excluir serviço:", error);
    return NextResponse.json(
      { error: "Não foi possível excluir o serviço." },
      { status: 500 }
    );
  }
}
