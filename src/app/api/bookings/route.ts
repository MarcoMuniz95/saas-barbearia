import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, gte, inArray, lte, ne } from "drizzle-orm";
import { z } from "zod";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import {
  services,
  products,
  barbers,
  appointments,
  appointmentItems,
  scheduleBlocks,
  users,
  loyaltyCards,
} from "@/lib/db/schema";
import {
  buildSaoPauloDate,
  calculateAvailableSlots,
} from "@/lib/availability/engine";
import { hashPassword } from "@/lib/auth/password";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  toWhatsAppLink,
} from "@/lib/formatters/br";

const createBookingSchema = z.object({
  slug: z.string().min(1),
  serviceIds: z
    .array(z.string().uuid())
    .min(1, "Selecione pelo menos um serviço."),
  productIds: z.array(z.string().uuid()).optional().default([]),
  barberId: z.string().min(1), // UUID ou "ANY"
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido."),
  clientName: z.string().min(2, "Informe seu nome completo."),
  clientWhatsapp: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((digits) => digits.length >= 10 && digits.length <= 11, {
      message: "Informe um WhatsApp válido com DDD.",
    }),
  clientCpf: z
    .string()
    .optional()
    .transform((val) => (val ? val.replace(/\D/g, "") : "")),
  payMode: z.enum(["PIX_ONLINE", "IN_STORE"]).default("PIX_ONLINE"),
  notes: z.string().optional().default(""),
});

function toGoogleCalendarTimestamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const resolved = await getTenantBySlug(input.slug);
    if (!resolved || !resolved.settings) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const { tenant, settings } = resolved;
    if (tenant.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Esta unidade não está recebendo novos agendamentos no momento." },
        { status: 403 }
      );
    }

    if (
      settings.requireFullRegistration &&
      (!input.clientCpf || input.clientCpf.length < 11)
    ) {
      return NextResponse.json(
        { error: "Esta barbearia exige CPF válido para confirmar o agendamento." },
        { status: 400 }
      );
    }

    const bookingResult = await withTenantContext(tenant.id, async (tx) => {
      // 1. Valida serviços selecionados
      const selectedServices = await tx
        .select()
        .from(services)
        .where(inArray(services.id, input.serviceIds));

      const activeServices = selectedServices.filter((s) => s.active);
      if (activeServices.length === 0) {
        throw new Error("Serviço selecionado não está mais disponível.");
      }

      // 2. Valida produtos de Upsell opcionais
      const selectedProducts =
        input.productIds.length > 0
          ? (
              await tx
                .select()
                .from(products)
                .where(inArray(products.id, input.productIds))
            ).filter((p) => p.active && p.stockQty > 0)
          : [];

      const totalDurationMin = activeServices.reduce(
        (sum, s) => sum + s.durationMin,
        0
      );

      // 3. Revalida disponibilidade dentro da transação (trava anti-conflito)
      const dayStart = buildSaoPauloDate(input.date, "00:00");
      const dayEnd = buildSaoPauloDate(input.date, "23:59");

      const tenantBarbers = await tx.select().from(barbers);
      const dayAppointments = await tx
        .select()
        .from(appointments)
        .where(
          and(
            gte(appointments.startAt, dayStart),
            lte(appointments.startAt, dayEnd),
            ne(appointments.status, "CANCELED")
          )
        );
      const dayBlocks = await tx
        .select()
        .from(scheduleBlocks)
        .where(
          and(
            lte(scheduleBlocks.startAt, dayEnd),
            gte(scheduleBlocks.endAt, dayStart)
          )
        );

      const availability = calculateAvailableSlots({
        dateStr: input.date,
        durationMin: totalDurationMin,
        slotIntervalMin: settings.slotIntervalMin,
        minAdvanceHours: settings.minAdvanceHours,
        vipSlotEnabled: settings.vipSlotEnabled,
        vipSlotMarkupPercent: settings.vipSlotMarkupPercent,
        tenantOpeningHours: settings.openingHours,
        barbers: tenantBarbers
          .filter((b) => b.active)
          .map((b) => ({
            id: b.id,
            name: b.name,
            workingHours: b.workingHours,
          })),
        requestedBarberId: input.barberId,
        appointments: dayAppointments.map((a) => ({
          barberId: a.barberId,
          startAt: new Date(a.startAt),
          endAt: new Date(a.endAt),
        })),
        blocks: dayBlocks.map((blk) => ({
          barberId: blk.barberId,
          startAt: new Date(blk.startAt),
          endAt: new Date(blk.endAt),
        })),
      });

      const matchedSlot = availability.slots.find((s) => s.time === input.time);
      if (!matchedSlot) {
        throw new Error(
          "Este horário acabou de ser ocupado. Por favor, escolha outro horário."
        );
      }

      const assignedBarberId =
        input.barberId === "ANY"
          ? matchedSlot.recommendedBarberId
          : input.barberId;
      const assignedBarber = tenantBarbers.find((b) => b.id === assignedBarberId);
      if (!assignedBarber) {
        throw new Error("Profissional selecionado indisponível.");
      }

      // 4. Cálculo financeiro: Serviços + Horário VIP + Upsell Produto - Desconto Pix Online
      const servicesSubtotalCents = activeServices.reduce(
        (sum, s) => sum + s.priceCents,
        0
      );
      const vipAddonCents = matchedSlot.isVip
        ? Math.round(
            servicesSubtotalCents * (matchedSlot.vipMarkupPercent / 100)
          )
        : 0;
      const productsSubtotalCents = selectedProducts.reduce(
        (sum, p) => sum + p.priceCents,
        0
      );

      const grossCents =
        servicesSubtotalCents + vipAddonCents + productsSubtotalCents;

      const discountCents =
        input.payMode === "PIX_ONLINE" && settings.onlineDiscountPercent > 0
          ? Math.round(grossCents * (settings.onlineDiscountPercent / 100))
          : 0;

      const finalPriceCents = Math.max(0, grossCents - discountCents);

      // 5. Vincula ou cria cliente no CRM da barbearia pelo WhatsApp
      const allUsers = await tx.select().from(users);
      let clientUser = allUsers.find(
        (u) =>
          u.role === "CLIENT" &&
          u.whatsapp.replace(/\D/g, "") === input.clientWhatsapp
      );

      if (!clientUser) {
        const guestPass = await hashPassword("demo123");
        const [created] = await tx
          .insert(users)
          .values({
            tenantId: tenant.id,
            role: "CLIENT",
            name: input.clientName.trim(),
            email: `${input.clientWhatsapp}@cliente.${tenant.slug}.local`,
            whatsapp: input.clientWhatsapp,
            cpf: input.clientCpf || "",
            passwordHash: guestPass,
            lastVisitAt: new Date(),
          })
          .returning();
        clientUser = created;

        await tx.insert(loyaltyCards).values({
          tenantId: tenant.id,
          clientId: clientUser.id,
          stampsEarned: 1,
          stampsRequired: 10,
          rewardsClaimed: 0,
        });
      }

      const startAt = new Date(matchedSlot.startIso);
      const endAt = new Date(matchedSlot.endIso);

      const [createdAppointment] = await tx
        .insert(appointments)
        .values({
          tenantId: tenant.id,
          clientId: clientUser.id,
          clientName: input.clientName.trim(),
          clientWhatsapp: input.clientWhatsapp,
          barberId: assignedBarber.id,
          startAt,
          endAt,
          totalDurationMin,
          totalPriceCents: finalPriceCents,
          status: "CONFIRMED",
          paymentMethod: input.payMode === "PIX_ONLINE" ? "PIX" : null,
          isVipSlot: matchedSlot.isVip,
          discountCents,
          prepaidStatus:
            input.payMode === "PIX_ONLINE"
              ? "PIX_ONLINE_PAID"
              : settings.requireDeposit
              ? "DEPOSIT_PAID"
              : "NONE",
          originType: "ONLINE",
          notes: input.notes,
        })
        .returning();

      const itemsToInsert = [
        ...activeServices.map((svc) => ({
          tenantId: tenant.id,
          appointmentId: createdAppointment.id,
          itemType: "SERVICE" as const,
          referenceId: svc.id,
          nameSnapshot: svc.name,
          priceCents: svc.priceCents,
          durationMin: svc.durationMin,
          quantity: 1,
        })),
        ...selectedProducts.map((prod) => ({
          tenantId: tenant.id,
          appointmentId: createdAppointment.id,
          itemType: "PRODUCT" as const,
          referenceId: prod.id,
          nameSnapshot: `${prod.name} (Upsell Checkout)`,
          priceCents: prod.priceCents,
          durationMin: 0,
          quantity: 1,
        })),
      ];

      await tx.insert(appointmentItems).values(itemsToInsert);

      return {
        appointment: createdAppointment,
        barberName: assignedBarber.name,
        serviceNames: activeServices.map((s) => s.name),
        productNames: selectedProducts.map((p) => p.name),
        vipAddonCents,
        discountCents,
        finalPriceCents,
      };
    });

    revalidatePath(`/${tenant.slug}`);
    revalidatePath(`/${tenant.slug}/minha-conta`);
    revalidatePath(`/${tenant.slug}/admin`);

    const startDate = new Date(bookingResult.appointment.startAt);
    const endDate = new Date(bookingResult.appointment.endAt);
    const summaryTitle = `${bookingResult.serviceNames.join(" + ")} — ${tenant.name}`;

    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      summaryTitle
    )}&dates=${toGoogleCalendarTimestamp(startDate)}/${toGoogleCalendarTimestamp(
      endDate
    )}&details=${encodeURIComponent(
      `Profissional: ${bookingResult.barberName}\nValor: ${formatCurrencyBRL(
        bookingResult.finalPriceCents
      )}`
    )}&location=${encodeURIComponent(settings.address)}`;

    const whatsappConfirmUrl = toWhatsAppLink(
      settings.whatsapp || input.clientWhatsapp,
      `Olá! Acabei de confirmar meu agendamento na *${tenant.name}*:\n` +
        `✂️ Serviço: ${bookingResult.serviceNames.join(" + ")}\n` +
        (bookingResult.productNames.length > 0
          ? `🛍️ Produto reservado: ${bookingResult.productNames.join(", ")}\n`
          : "") +
        `💈 Profissional: ${bookingResult.barberName}\n` +
        `📅 Data/Hora: ${formatDateTimeBR(startDate)}\n` +
        `💰 Total: ${formatCurrencyBRL(bookingResult.finalPriceCents)}`
    );

    return NextResponse.json({
      ok: true,
      booking: {
        id: bookingResult.appointment.id,
        code: bookingResult.appointment.id.slice(0, 8).toUpperCase(),
        barberName: bookingResult.barberName,
        serviceNames: bookingResult.serviceNames,
        productNames: bookingResult.productNames,
        startAt: bookingResult.appointment.startAt,
        totalDurationMin: bookingResult.appointment.totalDurationMin,
        vipAddonCents: bookingResult.vipAddonCents,
        discountCents: bookingResult.discountCents,
        finalPriceCents: bookingResult.finalPriceCents,
        clientWhatsapp: input.clientWhatsapp,
        googleCalendarUrl,
        whatsappConfirmUrl,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao processar agendamento.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
