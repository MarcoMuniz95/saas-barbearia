import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import {
  appointments,
  barbers,
  commissions,
  financialTransactions,
  loyaltyCards,
  users,
} from "@/lib/db/schema";

const statusSchema = z.object({
  slug: z.string().min(1),
  status: z.enum(["CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELED"]),
  paymentMethod: z.enum(["PIX", "CARD", "CASH", "SUBSCRIPTION"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { slug, status, paymentMethod } = parsed.data;
    const resolved = await getTenantBySlug(slug);
    if (!resolved) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const { tenant } = resolved;
    const allowed =
      session.role === "SUPER_ADMIN" ||
      ((session.role === "TENANT_ADMIN" || session.role === "BARBER") &&
        session.tenantId === tenant.id);

    if (!allowed) {
      return NextResponse.json(
        { error: "Sem permissão para atualizar este agendamento." },
        { status: 403 }
      );
    }

    await withTenantContext(tenant.id, async (tx) => {
      const [appt] = await tx
        .select()
        .from(appointments)
        .where(eq(appointments.id, id))
        .limit(1);

      if (!appt) {
        throw new Error("Agendamento não encontrado.");
      }

      const finalMethod = paymentMethod || appt.paymentMethod || "PIX";

      await tx
        .update(appointments)
        .set({
          status,
          ...(status === "COMPLETED" ? { paymentMethod: finalMethod } : {}),
        })
        .where(eq(appointments.id, id));

      // Ao concluir pela primeira vez, gera receita no caixa, comissão e selo de fidelidade
      if (status === "COMPLETED" && appt.status !== "COMPLETED") {
        const existingTx = await tx
          .select()
          .from(financialTransactions)
          .where(eq(financialTransactions.appointmentId, appt.id))
          .limit(1);

        if (existingTx.length === 0) {
          await tx.insert(financialTransactions).values({
            tenantId: tenant.id,
            appointmentId: appt.id,
            type: "INCOME",
            category: "Atendimento",
            paymentMethod: finalMethod,
            amountCents: appt.totalPriceCents,
            description: `Atendimento — ${appt.clientName}`,
          });
        }

        const existingComm = await tx
          .select()
          .from(commissions)
          .where(eq(commissions.appointmentId, appt.id))
          .limit(1);

        if (existingComm.length === 0) {
          const [barber] = await tx
            .select()
            .from(barbers)
            .where(eq(barbers.id, appt.barberId))
            .limit(1);

          if (barber) {
            const commissionCents =
              barber.commissionType === "PERCENT"
                ? Math.round((appt.totalPriceCents * barber.commissionValue) / 100)
                : barber.commissionValue;

            await tx.insert(commissions).values({
              tenantId: tenant.id,
              barberId: barber.id,
              appointmentId: appt.id,
              grossAmountCents: appt.totalPriceCents,
              commissionAmountCents: commissionCents,
              ruleSnapshot:
                barber.commissionType === "PERCENT"
                  ? `${barber.commissionValue}% sobre atendimento`
                  : "Valor fixo por atendimento",
              status: "PENDING",
            });
          }
        }

        if (appt.clientId) {
          await tx
            .update(users)
            .set({ lastVisitAt: new Date() })
            .where(eq(users.id, appt.clientId));

          const [card] = await tx
            .select()
            .from(loyaltyCards)
            .where(eq(loyaltyCards.clientId, appt.clientId))
            .limit(1);

          if (card) {
            const nextStamps = card.stampsEarned + 1;
            const unlocked = nextStamps >= card.stampsRequired;
            await tx
              .update(loyaltyCards)
              .set({
                stampsEarned: unlocked ? 0 : nextStamps,
                rewardsClaimed: unlocked
                  ? card.rewardsClaimed + 1
                  : card.rewardsClaimed,
                updatedAt: new Date(),
              })
              .where(eq(loyaltyCards.id, card.id));
          }
        }
      }
    });

    revalidatePath(`/${slug}/admin`);
    revalidatePath(`/${slug}/barbeiro`);
    revalidatePath(`/${slug}/minha-conta`);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao atualizar agendamento.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
