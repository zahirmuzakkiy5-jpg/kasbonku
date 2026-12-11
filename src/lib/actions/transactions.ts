"use server";

import { revalidatePath } from "next/cache";
import { getActionContext, businessErrorMessage } from "@/lib/actions/helpers";
import { fieldErrors, transactionSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

export interface CreatedTransaction {
  transactionId: string;
  invoiceId: string;
  invoiceNumber: string;
}

export async function createTransactionAction(
  input: unknown,
): Promise<ActionResult<CreatedTransaction>> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data kasbon.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const values = parsed.data;

  const { data, error } = await context.supabase.rpc("create_transaction", {
    p_customer_id: values.customerId,
    p_transaction_date: values.transactionDate,
    p_due_date: values.dueDate ?? null,
    p_discount: values.discount,
    p_notes: values.notes ?? null,
    p_items: values.items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
    p_idempotency_key: values.idempotencyKey,
  });

  if (error) {
    console.error("createTransactionAction", error);
    return { ok: false, message: businessErrorMessage(error.message) };
  }

  const result = data as {
    transaction_id: string;
    invoice_id: string;
    invoice_number: string;
  };

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/invoices");
  revalidatePath("/customers");

  return {
    ok: true,
    data: {
      transactionId: result.transaction_id,
      invoiceId: result.invoice_id,
      invoiceNumber: result.invoice_number,
    },
  };
}
