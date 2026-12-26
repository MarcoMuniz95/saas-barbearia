import type { WeeklySchedule } from "@/lib/db/schema";

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(212, 175, 55, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function adjustHexBrightness(hex: string, percent: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const factor = percent / 100;
  const r = clamp(rgb.r + (factor > 0 ? (255 - rgb.r) * factor : rgb.r * factor));
  const g = clamp(rgb.g + (factor > 0 ? (255 - rgb.g) * factor : rgb.g * factor));
  const b = clamp(rgb.b + (factor > 0 ? (255 - rgb.b) * factor : rgb.b * factor));
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * toLinear(rgb.r) +
    0.7152 * toLinear(rgb.g) +
    0.0722 * toLinear(rgb.b)
  );
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getAccessibleForeground(bgHex: string): string {
  const darkInk = "#0B0A09";
  const lightInk = "#FFFFFF";
  const contrastDark = getContrastRatio(bgHex, darkInk);
  const contrastLight = getContrastRatio(bgHex, lightInk);
  return contrastDark >= contrastLight ? darkInk : lightInk;
}

export function getWcagStatus(
  fgHex: string,
  bgHex: string
): { ratio: number; level: "AAA" | "AA" | "LOW" } {
  const ratio = getContrastRatio(fgHex, bgHex);
  if (ratio >= 7) return { ratio, level: "AAA" };
  if (ratio >= 4.5) return { ratio, level: "AA" };
  return { ratio, level: "LOW" };
}

const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

const WEEKDAY_SHORT_PT: Record<string, string> = {
  sunday: "dom",
  monday: "seg",
  tuesday: "ter",
  wednesday: "qua",
  thursday: "qui",
  friday: "sex",
  saturday: "sáb",
};

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
}

export function getShopLiveStatus(openingHours: WeeklySchedule): {
  isOpen: boolean;
  label: string;
  todayHours: string;
} {
  const now = new Date();
  const spParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (t: string) => spParts.find((p) => p.type === t)?.value || "00";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const currentMin =
    (parseInt(get("hour"), 10) % 24) * 60 + parseInt(get("minute"), 10);

  const ref = new Date(`${dateStr}T12:00:00-03:00`);
  const todayIdx = ref.getUTCDay();
  const todayKey = WEEKDAY_KEYS[todayIdx];
  const today = openingHours?.[todayKey];

  if (today?.enabled) {
    const openMin = parseMinutes(today.open);
    const closeMin = parseMinutes(today.close);
    const todayHours = `${today.open} às ${today.close}`;

    if (currentMin >= openMin && currentMin < closeMin) {
      return {
        isOpen: true,
        label: `Aberto agora · Fecha às ${today.close}`,
        todayHours,
      };
    }

    if (currentMin < openMin) {
      return {
        isOpen: false,
        label: `Abre hoje às ${today.open}`,
        todayHours,
      };
    }
  }

  for (let offset = 1; offset <= 7; offset++) {
    const nextKey = WEEKDAY_KEYS[(todayIdx + offset) % 7];
    const nextDay = openingHours?.[nextKey];
    if (nextDay?.enabled) {
      return {
        isOpen: false,
        label:
          offset === 1
            ? `Fechado · Abre amanhã às ${nextDay.open}`
            : `Fechado · Abre ${WEEKDAY_SHORT_PT[nextKey]} às ${nextDay.open}`,
        todayHours: today?.enabled ? `${today.open} às ${today.close}` : "Fechado hoje",
      };
    }
  }

  return {
    isOpen: false,
    label: "Consulte os horários",
    todayHours: "Sob consulta",
  };
}
