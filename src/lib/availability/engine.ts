import type { WeeklySchedule } from "@/lib/db/schema";

const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export interface BarberCandidate {
  id: string;
  name: string;
  workingHours: WeeklySchedule;
}

export interface TimeInterval {
  barberId: string;
  startAt: Date;
  endAt: Date;
}

export interface ComputedSlot {
  time: string; // "HH:MM"
  startIso: string;
  endIso: string;
  isVip: boolean;
  vipMarkupPercent: number;
  availableBarberIds: string[];
  recommendedBarberId: string;
  recommendedBarberName: string;
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
}

function minutesToHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function buildSaoPauloDate(dateStr: string, hhmm: string): Date {
  return new Date(`${dateStr}T${hhmm}:00-03:00`);
}

function isPeakVipHour(weekdayKey: string, startMinutes: number): boolean {
  // Horários nobres: almoço executivo (12:00-13:30), fim de tarde (>= 18:00) ou sábado pela manhã (09:00-13:00)
  if (startMinutes >= 18 * 60) return true;
  if (startMinutes >= 12 * 60 && startMinutes <= 13 * 60 + 30) return true;
  if (weekdayKey === "saturday" && startMinutes <= 13 * 60) return true;
  return false;
}

export function calculateAvailableSlots(params: {
  dateStr: string; // YYYY-MM-DD
  durationMin: number;
  slotIntervalMin: number;
  minAdvanceHours: number;
  vipSlotEnabled: boolean;
  vipSlotMarkupPercent: number;
  tenantOpeningHours: WeeklySchedule;
  barbers: BarberCandidate[];
   requestedBarberId: string; // UUID ou "ANY"
  appointments: TimeInterval[];
  blocks: TimeInterval[];
  now?: Date;
}): {
  open: boolean;
  weekdayKey: string;
  reason?: string;
  slots: ComputedSlot[];
} {
  const {
    dateStr,
    durationMin,
    slotIntervalMin,
    minAdvanceHours,
    vipSlotEnabled,
    vipSlotMarkupPercent,
    tenantOpeningHours,
    barbers,
    requestedBarberId,
    appointments,
    blocks,
    now = new Date(),
  } = params;

  const middayRef = new Date(`${dateStr}T12:00:00-03:00`);
  if (Number.isNaN(middayRef.getTime())) {
    return { open: false, weekdayKey: "monday", reason: "Data inválida.", slots: [] };
  }

  const weekdayKey = WEEKDAY_KEYS[middayRef.getUTCDay()];
  const shopDay = tenantOpeningHours[weekdayKey];

  if (!shopDay || !shopDay.enabled) {
    return {
      open: false,
      weekdayKey,
      reason: "A barbearia não abre neste dia da semana.",
      slots: [],
    };
  }

  const eligibleBarbers =
    requestedBarberId && requestedBarberId !== "ANY"
      ? barbers.filter((b) => b.id === requestedBarberId)
      : barbers;

  if (eligibleBarbers.length === 0) {
    return {
      open: false,
      weekdayKey,
      reason: "Nenhum profissional disponível para a seleção.",
      slots: [],
    };
  }

  const shopOpenMin = parseTimeToMinutes(shopDay.open);
  const shopCloseMin = parseTimeToMinutes(shopDay.close);
  const step = Math.max(15, slotIntervalMin || 30);
  const minAllowedTimestamp = now.getTime() + (minAdvanceHours || 0) * 60 * 60 * 1000;

  // Contagem de atendimentos do dia por barbeiro para balancear "Sem preferência"
  const loadByBarber = new Map<string, number>();
  for (const b of eligibleBarbers) {
    const count = appointments.filter((a) => a.barberId === b.id).length;
    loadByBarber.set(b.id, count);
  }

  const slots: ComputedSlot[] = [];

  for (
    let startMin = shopOpenMin;
    startMin + durationMin <= shopCloseMin;
    startMin += step
  ) {
    const endMin = startMin + durationMin;
    const startHHMM = minutesToHHMM(startMin);
    const endHHMM = minutesToHHMM(endMin);

    const slotStart = buildSaoPauloDate(dateStr, startHHMM);
    const slotEnd = buildSaoPauloDate(dateStr, endHHMM);

    if (slotStart.getTime() < minAllowedTimestamp) {
      continue;
    }

    const freeBarbers: BarberCandidate[] = [];

    for (const barber of eligibleBarbers) {
      const bDay = barber.workingHours?.[weekdayKey] ?? shopDay;
      if (!bDay || !bDay.enabled) continue;

      const bOpen = parseTimeToMinutes(bDay.open);
      const bClose = parseTimeToMinutes(bDay.close);
      if (startMin < bOpen || endMin > bClose) continue;

      // Verifica intervalo de almoço/pausa do barbeiro
      if (bDay.breakStart && bDay.breakEnd) {
        const brkStart = parseTimeToMinutes(bDay.breakStart);
        const brkEnd = parseTimeToMinutes(bDay.breakEnd);
        if (startMin < brkEnd && endMin > brkStart) {
          continue;
        }
      }

      // Verifica bloqueios pontuais na agenda
      const hasBlockConflict = blocks.some(
        (blk) =>
          blk.barberId === barber.id &&
          slotStart < blk.endAt &&
          slotEnd > blk.startAt
      );
      if (hasBlockConflict) continue;

      // Verifica agendamentos existentes
      const hasApptConflict = appointments.some(
        (appt) =>
          appt.barberId === barber.id &&
          slotStart < appt.endAt &&
          slotEnd > appt.startAt
      );
      if (hasApptConflict) continue;

      freeBarbers.push(barber);
    }

    if (freeBarbers.length > 0) {
      const sorted = [...freeBarbers].sort(
        (a, b) => (loadByBarber.get(a.id) ?? 0) - (loadByBarber.get(b.id) ?? 0)
      );
      const chosen = sorted[0];
      const isVip = vipSlotEnabled && isPeakVipHour(weekdayKey, startMin);

      slots.push({
        time: startHHMM,
        startIso: slotStart.toISOString(),
        endIso: slotEnd.toISOString(),
        isVip,
        vipMarkupPercent: isVip ? vipSlotMarkupPercent : 0,
        availableBarberIds: sorted.map((b) => b.id),
        recommendedBarberId: chosen.id,
        recommendedBarberName: chosen.name,
      });
    }
  }

  return {
    open: true,
    weekdayKey,
    slots,
  };
}
