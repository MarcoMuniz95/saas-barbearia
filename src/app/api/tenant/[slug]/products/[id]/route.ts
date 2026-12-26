import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { products } from "@/lib/db/schema";

const updateProductSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do produto.").max(120).optional(),
  description: z.string().trim().max(400).optional(),
  priceCents: z.number().int().min(100, "Informe um preço válido.").optional(),
  stockQty: z.number().int().min(0).max(9999).optional(),
  commissionPercent: z.number().int().min(0).max(100).optional(),
  imageUrl: z.string().optional(),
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
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const updated = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .update(products)
        .set(parsed.data)
        .where(eq(products.id, id))
        .returning();
      return row;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Produto não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true, product: updated });
  } catch (error) {
    console.error("Erro ao atualizar produto:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar o produto." },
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
        .delete(products)
        .where(eq(products.id, id))
        .returning();
      return row;
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Produto não encontrado." },
        { status: 404 }
      );
    }

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao excluir produto:", error);
    return NextResponse.json(
      { error: "Não foi possível excluir o produto." },
      { status: 500 }
    );
  }
}
