import { z } from "zod";

export const MAX_MONEY = 1_000_000_000_000;

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuid = z.string().regex(UUID_REGEX, "ID tidak valid.");
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid.")
  .refine((value) => !Number.isNaN(new Date(`${value}T12:00:00Z`).getTime()), {
    message: "Tanggal tidak valid.",
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter.`)
    .optional()
    .transform((value) => (value ? value : undefined));

const optionalPhone = z
  .string()
  .trim()
  .max(30, "Nomor telepon maksimal 30 karakter.")
  .regex(/^[0-9+\-()\s]*$/, "Nomor telepon hanya boleh berisi angka, spasi, +, -, dan ().")
  .optional()
  .transform((value) => (value ? value : undefined));

export const moneySchema = z
  .number({ message: "Nominal wajib berupa angka." })
  .int("Nominal harus bilangan bulat Rupiah.")
  .positive("Nominal harus lebih dari nol.")
  .max(MAX_MONEY, "Nominal terlalu besar.");

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});

export const registerSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(1, "Nama usaha wajib diisi.")
      .max(120, "Nama usaha maksimal 120 karakter."),
    ownerName: z
      .string()
      .trim()
      .max(120, "Nama pemilik maksimal 120 karakter.")
      .optional(),
    email: z.string().trim().email("Format email tidak valid."),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak sama.",
  });

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama pelanggan wajib diisi.")
    .max(120, "Nama pelanggan maksimal 120 karakter."),
  phone: optionalPhone,
  address: optionalText(500),
  notes: optionalText(1000),
});

export const transactionItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Deskripsi item wajib diisi.")
    .max(160, "Deskripsi item maksimal 160 karakter."),
  quantity: z
    .number({ message: "Jumlah wajib berupa angka." })
    .positive("Jumlah harus lebih dari nol.")
    .max(1_000_000, "Jumlah terlalu besar."),
  unit_price: moneySchema,
});

export const transactionSchema = z
  .object({
    idempotencyKey: uuid,
    customerId: uuid,
    transactionDate: dateOnly,
    dueDate: dateOnly.optional().or(z.literal("")).transform((value) => value || undefined),
    discount: z
      .number({ message: "Diskon wajib berupa angka." })
      .int("Diskon harus bilangan bulat Rupiah.")
      .min(0, "Diskon tidak boleh negatif.")
      .max(MAX_MONEY, "Diskon terlalu besar."),
    notes: optionalText(1000),
    items: z
      .array(transactionItemSchema)
      .min(1, "Minimal satu item.")
      .max(50, "Maksimal 50 item."),
  })
  .refine(
    (values) => {
      const subtotal = values.items.reduce(
        (sum, item) => sum + Math.round(item.quantity * item.unit_price),
        0,
      );
      return values.discount < subtotal;
    },
    { path: ["discount"], message: "Diskon harus lebih kecil dari subtotal." },
  )
  .refine(
    (values) => {
      const subtotal = values.items.reduce(
        (sum, item) => sum + Math.round(item.quantity * item.unit_price),
        0,
      );
      return subtotal - values.discount > 0;
    },
    { path: ["items"], message: "Total transaksi harus lebih dari nol." },
  );

export const paymentSchema = z.object({
  transactionId: uuid,
  amount: moneySchema,
  method: z.enum(["tunai", "transfer", "lainnya"], {
    message: "Metode pembayaran tidak valid.",
  }),
  paidAt: dateOnly,
  note: optionalText(500),
  clientRequestId: uuid,
});

export const voidPaymentSchema = z.object({
  paymentId: uuid,
  reason: z
    .string()
    .trim()
    .min(3, "Alasan minimal 3 karakter.")
    .max(300, "Alasan maksimal 300 karakter."),
});

export const settingsSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(1, "Nama usaha wajib diisi.")
    .max(120, "Nama usaha maksimal 120 karakter."),
  ownerName: optionalText(120),
  phone: optionalPhone,
  address: optionalText(500),
  invoicePrefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,8}$/, "Prefix 2-8 karakter, hanya huruf dan angka."),
});

export const archiveCustomerSchema = z.object({
  customerId: uuid,
  archive: z.boolean(),
});

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    result[key] = [...(result[key] ?? []), issue.message];
  }
  return result;
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Data tidak valid.";
}
