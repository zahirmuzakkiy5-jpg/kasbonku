"use server";

import { revalidatePath } from "next/cache";
import { getActionContext } from "@/lib/actions/helpers";
import { fieldErrors, settingsSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

export async function updateSettingsAction(input: unknown): Promise<ActionResult> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data usaha.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const values = parsed.data;
  const { error } = await context.supabase
    .from("profiles")
    .update({
      business_name: values.businessName,
      owner_name: values.ownerName ?? null,
      phone: values.phone ?? null,
      address: values.address ?? null,
      invoice_prefix: values.invoicePrefix,
    })
    .eq("id", context.user.id);

  if (error) {
    console.error("updateSettingsAction", error);
    return { ok: false, message: "Pengaturan usaha gagal disimpan." };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/invoices");
  revalidatePath("/transactions");
  return { ok: true };
}
