import { NextResponse } from "next/server";
import { and, gte, lte, ne } from "drizzle-orm";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { withTenantContext } from "@/lib/db/tenant-context";
import { barbers, appointments, scheduleBlocks } from "@/lib/db/schema";
import {
  buildSaoPauloDate,
  calculateAvailableSlots,
} from "@/lib/availability/engine";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = (searchParams.get("slug") || "").trim();
    const dateStr = (searchParams.get("date") || "").trim();
    const barberId = (searchParams.get("barberId") || "ANY").trim();
    const durationMin = Math.max(
      15,
      parseInt(searchParams.get("durationMin") || "30", 10) || 30
    );

    if (!slug || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json(
        { error: "Parâmetros slug e date (YYYY-MM-DD) são obrigatórios." },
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
    const dayStart = buildSaoPauloDate(dateStr, "00:00");
    const dayEnd = buildSaoPauloDate(dateStr, "23:59");

    const data = await withTenantContext(tenant.id, async (tx) => {
      const activeBarbers = await tx.select().from(barbers);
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

      return {
        barbers: activeBarbers.filter((b) => b.active),
        appointments: dayAppointments,
        blocks: dayBlocks,
      };
    });

    const result = calculateAvailableSlots({
      dateStr,
      durationMin,
      slotIntervalMin: settings.slotIntervalMin,
      minAdvanceHours: settings.minAdvanceHours,
      vipSlotEnabled: settings.vipSlotEnabled,
      vipSlotMarkupPercent: settings.vipSlotMarkupPercent,
      tenantOpeningHours: settings.openingHours,
      barbers: data.barbers.map((b) => ({
        id: b.id,
        name: b.name,
        workingHours: b.workingHours,
      })),
      requestedBarberId: barberId,
      appointments: data.appointments.map((a) => ({
        barberId: a.barberId,
        startAt: new Date(a.startAt),
        endAt: new Date(a.endAt),
      })),
      blocks: data.blocks.map((blk) => ({
        barberId: blk.barberId,
        startAt: new Date(blk.startAt),
        endAt: new Date(blk.endAt),
      })),
    });

    return NextResponse.json({
      slotIntervalMin: settings.slotIntervalMin,
      onlineDiscountPercent: settings.onlineDiscountPercent,
      vipSlotEnabled: settings.vipSlotEnabled,
      vipSlotMarkupPercent: settings.vipSlotMarkupPercent,
      ...result,
    });
  } catch (error) {
    console.error("Erro em /api/availability:", error);
    return NextResponse.json(
      { error: "Erro ao calcular horários disponíveis." },
      { status: 500 }
    );
  }
}
