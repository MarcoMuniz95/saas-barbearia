import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { tenants } from "@/lib/db/schema";

const patchTenantSchema = z.object({
  status: z.enum(["ACTIVE", "TRIAL", "SUSPENDED"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchTenantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    }

    const updated = await withSuperAdminContext(async (tx) => {
      const [row] = await tx
        .update(tenants)
        .set({ status: parsed.data.status })
        .where(eq(tenants.id, id))
        .returning();
      return row;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    revalidatePath("/super-admin");
    revalidatePath(`/${updated.slug}`, "layout");

    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    console.error("Erro ao atualizar tenant:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar a barbearia." },
      { status: 500 }
    );
  }
}
