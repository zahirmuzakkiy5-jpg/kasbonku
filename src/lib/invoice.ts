export interface DraftItem {
  description: string;
  quantity: number;
  unit_price: number;
}

export interface CalculatedTotals {
  subtotal: number;
  discount: number;
  total: number;
  lines: number[];
}

export function lineTotal(quantity: number, unitPrice: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return 0;
  return Math.round(quantity * unitPrice);
}

export function calculateTotals(items: DraftItem[], discount: number): CalculatedTotals {
  const safeDiscount = Number.isFinite(discount) ? Math.max(0, Math.trunc(discount)) : 0;
  const lines = items.map((item) => lineTotal(item.quantity, item.unit_price));
  const subtotal = lines.reduce((sum, value) => sum + value, 0);
  return {
    subtotal,
    discount: safeDiscount,
    total: Math.max(0, subtotal - safeDiscount),
    lines,
  };
}

/** Format nomor invoice untuk tampilan/validasi. Nomor final tetap dibuat di database. */
export function formatInvoiceNumber(prefix: string, date: string, sequence: number): string {
  const safePrefix = prefix.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 8) || "INV";
  const period = date.slice(0, 7).replace("-", "");
  return `${safePrefix}-${period}-${String(sequence).padStart(4, "0")}`;
}
