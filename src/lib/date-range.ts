import { dateInJakarta } from "@/lib/format";

export type PeriodKey = "7d" | "30d" | "this_month" | "last_month" | "this_year" | "all";

export interface PeriodRange {
  key: PeriodKey;
  label: string;
  from: string | null;
  to: string | null;
}

const PERIOD_LABELS: Record<PeriodKey, string> = {
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  this_month: "Bulan ini",
  last_month: "Bulan lalu",
  this_year: "Tahun ini",
  all: "Semua waktu",
};

function parts(date: Date) {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    formatted.find((part) => part.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
  };
}

function iso(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function parsePeriod(value: string | null | undefined): PeriodKey {
  const allowed: PeriodKey[] = [
    "7d",
    "30d",
    "this_month",
    "last_month",
    "this_year",
    "all",
  ];
  return allowed.includes(value as PeriodKey) ? (value as PeriodKey) : "this_month";
}

export function getPeriodRange(
  key: PeriodKey,
  now = new Date(),
): PeriodRange {
  const current = parts(now);
  const today = dateInJakarta(now);
  const startOfMonth = iso(current.year, current.month, 1);

  switch (key) {
    case "7d":
      return {
        key,
        label: PERIOD_LABELS[key],
        from: addDays(today, -6),
        to: today,
      };
    case "30d":
      return {
        key,
        label: PERIOD_LABELS[key],
        from: addDays(today, -29),
        to: today,
      };
    case "this_month": {
      const end = iso(current.year, current.month + 1, 0);
      return { key, label: PERIOD_LABELS[key], from: startOfMonth, to: end };
    }
    case "last_month": {
      const previous = new Date(Date.UTC(current.year, current.month - 2, 15));
      const previousParts = parts(previous);
      return {
        key,
        label: PERIOD_LABELS[key],
        from: iso(previousParts.year, previousParts.month, 1),
        to: iso(previousParts.year, previousParts.month + 1, 0),
      };
    }
    case "this_year":
      return {
        key,
        label: PERIOD_LABELS[key],
        from: iso(current.year, 1, 1),
        to: iso(current.year, 12, 31),
      };
    case "all":
    default:
      return { key: "all", label: PERIOD_LABELS.all, from: null, to: null };
  }
}

export function periodOptions(): Array<{ key: PeriodKey; label: string }> {
  return (Object.keys(PERIOD_LABELS) as PeriodKey[]).map((key) => ({
    key,
    label: PERIOD_LABELS[key],
  }));
}
