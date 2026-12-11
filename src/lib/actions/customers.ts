"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActionContext } from "@/lib/actions/helpers";
import { archiveCustomerSchema, customerSchema, fieldErrors } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

const updateCustomerSchema = customerSchema.extend({
  id: z.string().uuid("ID pelanggan tidak valid."),
});

export async function createCustomerAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data pelanggan.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const { data, error } = await context.supabase
    .from("customers")
    .insert({
      user_id: context.user.id,
      name: parsed.data.name,
      phone: parsed.data.phone ?? null,
      address: parsed.data.address ?? null,
      notes: parsed.data.notes ?? null,
    })
    .select("id")
    .single();

  if (error) {
    console.error("createCustomerAction", error);
    return { ok: false, message: "Pelanggan gagal disimpan." };
  }

  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { ok: true, data: { id: data.id as string } };
}

export async function updateCustomerAction(input: unknown): Promise<ActionResult> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = updateCustomerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data pelanggan.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const { id, ...values } = parsed.data;
  const { error } = await context.supabase
    .from("customers")
    .update({
      name: values.name,
      phone: values.phone ?? null,
      address: values.address ?? null,
      notes: values.notes ?? null,
    })
    .eq("id", id)
    .eq("user_id", context.user.id);

  if (error) {
    console.error("updateCustomerAction", error);
    return { ok: false, message: "Perubahan pelanggan gagal disimpan." };
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  return { ok: true };
}

export async function archiveCustomerAction(input: unknown): Promise<ActionResult> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = archiveCustomerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Permintaan tidak valid." };
  }

  if (parsed.data.archive) {
    const { count, error } = await context.supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.user.id)
      .eq("customer_id", parsed.data.customerId)
      .is("voided_at", null)
      .neq("status", "lunas");

    if (error) {
      console.error("archiveCustomerAction", error);
      return { ok: false, message: "Status piutang gagal diperiksa." };
    }

    if ((count ?? 0) > 0) {
      return {
        ok: false,
        message:
          "Pelanggan masih memiliki kasbon yang belum lunas. Selesaikan atau void pembayarannya terlebih dahulu.",
      };
    }
  }

  const { error } = await context.supabase
    .from("customers")
    .update({ archived_at: parsed.data.archive ? new Date().toISOString() : null })
    .eq("id", parsed.data.customerId)
    .eq("user_id", context.user.id);

  if (error) {
    console.error("archiveCustomerAction", error);
    return { ok: false, message: "Data pelanggan gagal diperbarui." };
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${parsed.data.customerId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
