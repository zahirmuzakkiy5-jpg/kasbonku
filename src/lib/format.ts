import type { PaymentMethod, TransactionStatus } from "@/lib/types";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

export function toSafeInteger(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.trunc(numeric);
}

export function formatRupiah(value: number | string | null | undefined): string {
  return rupiahFormatter.format(toSafeInteger(value));
}

export function formatNumber(value: number | string | null | undefined): string {
  return numberFormatter.format(toSafeInteger(value));
}

export function formatQuantity(value: number | string): string {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return "0";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(numeric);
}

export function parseRupiahInput(value: string): number {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Math.min(Number.parseInt(digits, 10), Number.MAX_SAFE_INTEGER);
}

/** Tanggal bisnis (YYYY-MM-DD) hari ini menurut Asia/Jakarta. */
export function todayJakarta(date = new Date()): string {
  return dateInJakarta(date);
}

export function dateInJakarta(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Format tanggal YYYY-MM-DD tanpa pergeseran zona waktu. */
export function formatDateId(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date =
    value instanceof Date
      ? value
      : new Date(`${value.slice(0, 10)}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatLongDateId(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date =
    value instanceof Date ? value : new Date(`${value.slice(0, 10)}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatDateTimeId(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function statusLabel(status: TransactionStatus): string {
  const labels: Record<TransactionStatus, string> = {
    belum_lunas: "Belum lunas",
    sebagian: "Dibayar sebagian",
    lunas: "Lunas",
  };
  return labels[status];
}

export function paymentMethodLabel(method: PaymentMethod): string {
  const labels: Record<PaymentMethod, string> = {
    tunai: "Tunai",
    transfer: "Transfer",
    lainnya: "Lainnya",
  };
  return labels[method];
}

export function isOverdue(dueDate: string | null, status: TransactionStatus): boolean {
  if (!dueDate || status === "lunas") return false;
  return dueDate < todayJakarta();
}

export function remainingAmount(total: number, paid: number): number {
  return Math.max(0, toSafeInteger(total) - toSafeInteger(paid));
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function truncate(value: string, max = 60): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}
