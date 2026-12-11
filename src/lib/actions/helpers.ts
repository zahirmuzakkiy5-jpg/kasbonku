import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface ActionContext {
  supabase: SupabaseClient;
  user: User;
}

export async function getActionContext(): Promise<ActionContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}

export function businessErrorMessage(message: string): string {
  const safeMessages = [
    "Pembayaran melebihi sisa utang.",
    "Transaksi sudah dibatalkan.",
    "Transaksi tidak ditemukan.",
    "Pelanggan tidak ditemukan.",
    "Diskon harus lebih kecil dari subtotal.",
    "Total transaksi harus lebih dari nol.",
    "Jumlah item harus antara 1 dan 50.",
    "Tanggal transaksi wajib diisi.",
    "Jatuh tempo tidak boleh sebelum tanggal transaksi.",
    "Nominal pembayaran harus lebih dari nol.",
    "Alasan pembatalan wajib diisi minimal 3 karakter.",
    "Pembayaran tidak ditemukan.",
  ];
  return safeMessages.some((safe) => message.includes(safe))
    ? safeMessages.find((safe) => message.includes(safe)) ?? "Terjadi kesalahan."
    : "Terjadi kesalahan saat menyimpan data.";
}
