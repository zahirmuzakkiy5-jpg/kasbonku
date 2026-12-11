"use server";

import { revalidatePath } from "next/cache";
import { getActionContext, businessErrorMessage } from "@/lib/actions/helpers";
import { fieldErrors, paymentSchema, voidPaymentSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

export interface RecordedPayment {
  paymentId: string;
  paidAmount: number;
  status: string;
  remaining: number;
}

export async function recordPaymentAction(
  input: unknown,
): Promise<ActionResult<RecordedPayment>> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali data pembayaran.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const values = parsed.data;
  const { data, error } = await context.supabase.rpc("record_payment", {
    p_transaction_id: values.transactionId,
    p_amount: values.amount,
    p_method: values.method,
    p_paid_at: values.paidAt,
    p_note: values.note ?? null,
    p_client_request_id: values.clientRequestId,
  });

  if (error) {
    console.error("recordPaymentAction", error);
    return { ok: false, message: businessErrorMessage(error.message) };
  }

  const result = data as {
    payment_id: string;
    paid_amount: number;
    status: string;
    remaining: number;
  };

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath(`/transactions/${values.transactionId}`);
  revalidatePath("/invoices");
  revalidatePath("/customers");

  return {
    ok: true,
    data: {
      paymentId: result.payment_id,
      paidAmount: Number(result.paid_amount),
      status: result.status,
      remaining: Number(result.remaining),
    },
  };
}

export async function voidPaymentAction(input: unknown): Promise<ActionResult> {
  const context = await getActionContext();
  if (!context) return { ok: false, message: "Sesi Anda berakhir. Silakan masuk kembali." };

  const parsed = voidPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali alasan pembatalan.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const { error } = await context.supabase.rpc("void_payment", {
    p_payment_id: parsed.data.paymentId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    console.error("voidPaymentAction", error);
    return { ok: false, message: businessErrorMessage(error.message) };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/invoices");
  revalidatePath("/customers");
  return { ok: true };
}
