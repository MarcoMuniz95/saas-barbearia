import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { products } from "@/lib/db/schema";

const createProductSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do produto.").max(120),
  description: z.string().trim().max(400).optional().default(""),
  priceCents: z.number().int().min(100, "Informe um preço válido."),
  stockQty: z.number().int().min(0, "Estoque não pode ser negativo.").max(9999),
  commissionPercent: z.number().int().min(0).max(100).optional().default(10),
  imageUrl: z.string().optional().default(""),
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
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const created = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .insert(products)
        .values({
          tenantId: auth.tenant.id,
          name: parsed.data.name,
          description: parsed.data.description,
          priceCents: parsed.data.priceCents,
          stockQty: parsed.data.stockQty,
          commissionPercent: parsed.data.commissionPercent,
          imageUrl: parsed.data.imageUrl,
          active: parsed.data.active,
        })
        .returning();
      return row;
    });

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true, product: created }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar produto:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o produto." },
      { status: 500 }
    );
  }
}
