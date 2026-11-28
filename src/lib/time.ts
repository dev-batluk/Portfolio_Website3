const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
] as const;

const MONTHS_NOMINATIVE = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
] as const;

const WEEKDAYS_SHORT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"] as const;

export function getStudioNow(timezone = "Europe/Moscow"): {
  date: string;
  minutes: number;
  timestampMs: number;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const year = map.year ?? "2026";
  const month = map.month ?? "01";
  const day = map.day ?? "01";
  let hour = Number(map.hour ?? "0");
  if (hour === 24) hour = 0;
  const minute = Number(map.minute ?? "0");

  return {
    date: `${year}-${month}-${day}`,
    minutes: hour * 60 + minute,
    timestampMs: now.getTime(),
  };
}

export function parseDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateStr.split("-").map(Number);
  return {
    year: y || 2026,
    month: m || 1,
    day: d || 1,
  };
}

export function addDays(dateStr: string, days: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDayOfWeek(dateStr: string): number {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function dateDayDiff(fromDate: string, toDate: string): number {
  const a = parseDateParts(fromDate);
  const b = parseDateParts(toDate);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86_400_000);
}

export function getMinutesUntilBooking(
  bookingDate: string,
  startMinutes: number,
  timezone = "Europe/Moscow",
): number {
  const now = getStudioNow(timezone);
  const diffDays = dateDayDiff(now.date, bookingDate);
  return diffDays * 1440 + (startMinutes - now.minutes);
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatPrice(amount: number, currency = "₽"): string {
  const formatted = new Intl.NumberFormat("ru-RU").format(Math.round(amount));
  return `${formatted} ${currency}`;
}

export function formatRussianDate(dateStr: string): string {
  const { month, day } = parseDateParts(dateStr);
  const dow = getDayOfWeek(dateStr);
  const monthLabel = MONTHS_GENITIVE[month - 1] ?? "";
  const dowLabel = WEEKDAYS_SHORT[dow] ?? "";
  return `${day} ${monthLabel}, ${dowLabel}`;
}

export function formatRussianDateShort(dateStr: string): string {
  const { month, day } = parseDateParts(dateStr);
  return `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const name = MONTHS_NOMINATIVE[(m || 1) - 1] ?? monthKey;
  return `${name} ${y}`;
}

export function getWeekdayLabel(dayOfWeek: number): string {
  const labels = [
    "Воскресенье",
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
  ];
  return labels[dayOfWeek] ?? "";
}

export function getWeekdayShort(dateStr: string): string {
  return WEEKDAYS_SHORT[getDayOfWeek(dateStr)] ?? "";
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 11 && digits.startsWith("7")) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+7${digits}`;
  }
  return `+${digits}`;
}

export function formatPhoneDisplay(raw: string): string {
  const normalized = normalizePhone(raw);
  const d = normalized.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("7")) {
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }
  return raw;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}
