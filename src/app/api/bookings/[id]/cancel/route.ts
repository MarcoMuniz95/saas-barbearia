import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/session";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import { appointments } from "@/lib/db/schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const slug = String(body.slug || "").trim();
    const clientWhatsapp = String(body.clientWhatsapp || "").replace(/\D/g, "");

    if (!slug || !id) {
      return NextResponse.json(
        { error: "Dados insuficientes para cancelamento." },
        { status: 400 }
      );
    }

    const resolved = await getTenantBySlug(slug);
    if (!resolved || !resolved.settings) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const { tenant, settings } = resolved;
    const session = await getServerSession();

    await withTenantContext(tenant.id, async (tx) => {
      const [appt] = await tx
        .select()
        .from(appointments)
        .where(eq(appointments.id, id))
        .limit(1);

      if (!appt) {
        throw new Error("Agendamento não localizado.");
      }

      if (appt.status !== "CONFIRMED" && appt.status !== "PENDING") {
        throw new Error("Este agendamento não pode mais ser cancelado.");
      }

      const isAuthorizedStaff =
        session?.role === "SUPER_ADMIN" ||
        ((session?.role === "TENANT_ADMIN" || session?.role === "BARBER") &&
          session.tenantId === tenant.id);

      const isMatchingSessionClient =
        session?.role === "CLIENT" &&
        session.tenantId === tenant.id &&
        appt.clientId === session.userId;

      const isMatchingWhatsapp =
        clientWhatsapp.length >= 10 &&
        appt.clientWhatsapp.replace(/\D/g, "") === clientWhatsapp;

      if (!isAuthorizedStaff && !isMatchingSessionClient && !isMatchingWhatsapp) {
        throw new Error("Sem permissão para cancelar este agendamento.");
      }

      if (!isAuthorizedStaff) {
        const hoursRemaining =
          (new Date(appt.startAt).getTime() - Date.now()) / (1000 * 60 * 60);

        if (hoursRemaining < settings.cancelPolicyHours) {
          throw new Error(
            `Política de cancelamento: mínimo de ${settings.cancelPolicyHours}h de antecedência.`
          );
        }
      }

      await tx
        .update(appointments)
        .set({ status: "CANCELED" })
        .where(eq(appointments.id, id));
    });

    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/minha-conta`);
    revalidatePath(`/${slug}/admin`);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Não foi possível cancelar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
