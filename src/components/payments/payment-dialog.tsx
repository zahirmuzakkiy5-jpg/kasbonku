"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { recordPaymentAction } from "@/lib/actions/payments";
import { formatRupiah, todayJakarta } from "@/lib/format";
import { paymentSchema } from "@/lib/validation";

type FormValues = z.input<typeof paymentSchema>;
type FormOutput = z.output<typeof paymentSchema>;

export function PaymentDialog({
  transactionId,
  remaining,
  invoiceNumber,
  buttonLabel = "Catat pembayaran",
  variant = "primary",
}: {
  transactionId: string;
  remaining: number;
  invoiceNumber: string;
  buttonLabel?: string;
  variant?: "primary" | "secondary" | "success";
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      transactionId,
      amount: remaining,
      method: "tunai",
      paidAt: todayJakarta(),
      note: "",
      clientRequestId: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        transactionId,
        amount: remaining,
        method: "tunai",
        paidAt: todayJakarta(),
        note: "",
        clientRequestId: crypto.randomUUID(),
      });
    }
  }, [open, remaining, reset, transactionId]);

  const amount = useWatch({ control, name: "amount" });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await recordPaymentAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            try {
              setError(key as FieldPath<FormValues>, {
                type: "server",
                message: messages[0],
              });
            } catch {
              setError("root", { type: "server", message: messages[0] });
            }
          }
        }
        toast.error("Pembayaran gagal dicatat", result.message);
        return;
      }
      toast.success(
        "Pembayaran tercatat",
        result.data
          ? `Sisa utang ${formatRupiah(result.data.remaining)}`
          : "Status kasbon diperbarui.",
      );
      setOpen(false);
      router.refresh();
    });
  });

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        {buttonLabel}
      </Button>
      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title="Catat pembayaran"
        description={`${invoiceNumber} · sisa ${formatRupiah(remaining)}`}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-xs text-red-800">
              {errors.root.message}
            </p>
          ) : null}

          <div>
            <Label htmlFor="payment-amount">Nominal pembayaran</Label>
            <CurrencyInput
              id="payment-amount"
              value={Number(amount) || 0}
              onChange={(value) => setValue("amount", value, { shouldValidate: true })}
              aria-invalid={!!errors.amount}
            />
            <FieldError message={errors.amount?.message} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {remaining > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setValue("amount", remaining, { shouldValidate: true })
                  }
                  className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-semibold text-stone-600 hover:bg-stone-200"
                >
                  Lunasi {formatRupiah(remaining)}
                </button>
              ) : null}
              {remaining > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setValue("amount", Math.floor(remaining / 2), {
                      shouldValidate: true,
                    })
                  }
                  className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-semibold text-stone-600 hover:bg-stone-200"
                >
                  Setengah {formatRupiah(Math.floor(remaining / 2))}
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="payment-method">Metode</Label>
              <Select id="payment-method" {...register("method")}>
                <option value="tunai">Tunai</option>
                <option value="transfer">Transfer</option>
                <option value="lainnya">Lainnya</option>
              </Select>
              <FieldError message={errors.method?.message} />
            </div>
            <div>
              <Label htmlFor="payment-date">Tanggal bayar</Label>
              <Input
                id="payment-date"
                type="date"
                aria-invalid={!!errors.paidAt}
                {...register("paidAt")}
              />
              <FieldError message={errors.paidAt?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="payment-note">Catatan (opsional)</Label>
            <Textarea
              id="payment-note"
              rows={2}
              placeholder="Contoh: transfer BCA"
              {...register("note")}
            />
            <FieldError message={errors.note?.message} />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan…" : "Simpan pembayaran"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
