import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeTenantAdminApi } from "@/lib/auth/tenant-api-guard";
import { withTenantContext } from "@/lib/db/tenant-context";
import { services } from "@/lib/db/schema";

const createServiceSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(120),
  description: z.string().trim().max(400).optional().default(""),
  category: z.string().trim().min(2, "Informe a categoria.").max(60),
  priceCents: z.number().int().min(100, "Informe um preço válido."),
  durationMin: z
    .number()
    .int()
    .min(10, "Duração mínima de 10 minutos.")
    .max(360, "Duração máxima de 360 minutos."),
  isCombo: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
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
    const parsed = createServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const created = await withTenantContext(auth.tenant.id, async (tx) => {
      const [row] = await tx
        .insert(services)
        .values({
          tenantId: auth.tenant.id,
          name: parsed.data.name,
          description: parsed.data.description,
          category: parsed.data.category,
          priceCents: parsed.data.priceCents,
          durationMin: parsed.data.durationMin,
          isCombo: parsed.data.isCombo,
          featured: parsed.data.featured,
          active: parsed.data.active,
        })
        .returning();
      return row;
    });

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/admin`);
    revalidatePath(`/${slug}/admin/personalizacao`);

    return NextResponse.json({ ok: true, service: created }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar serviço:", error);
    return NextResponse.json(
      { error: "Não foi possível criar o serviço." },
      { status: 500 }
    );
  }
}
