"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { z } from "zod";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { recordPaymentAction } from "@/lib/actions/payments";
import { formatRupiah, todayJakarta } from "@/lib/format";
import type { PaymentOption } from "@/lib/data";
import { paymentSchema } from "@/lib/validation";

type FormValues = z.input<typeof paymentSchema>;
type FormOutput = z.output<typeof paymentSchema>;

export function PaymentForm({
  options,
  defaultTransactionId,
}: {
  options: PaymentOption[];
  defaultTransactionId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const defaultOption =
    options.find((option) => option.id === defaultTransactionId) ?? options[0];

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      transactionId: defaultOption?.id ?? "",
      amount: defaultOption?.remaining ?? 0,
      method: "tunai",
      paidAt: todayJakarta(),
      note: "",
      clientRequestId: "",
    },
  });

  useEffect(() => {
    setValue("clientRequestId", crypto.randomUUID(), { shouldValidate: false });
  }, [setValue]);

  const transactionId = useWatch({ control, name: "transactionId" });
  const amount = useWatch({ control, name: "amount" });
  const selected = options.find((option) => option.id === transactionId) ?? options[0];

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
        "Pembayaran berhasil dicatat",
        result.data ? `Sisa utang ${formatRupiah(result.data.remaining)}` : undefined,
      );
      router.push(`/transactions/${values.transactionId}`);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <Card>
        <CardHeader title="Detail pembayaran" />
        <CardBody className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-xs text-red-800">
              {errors.root.message}
            </p>
          ) : null}

          <div>
            <Label htmlFor="transactionId">Kasbon</Label>
            <Select
              id="transactionId"
              aria-invalid={!!errors.transactionId}
              {...register("transactionId", {
                onChange: (event) => {
                  const option = options.find(
                    (item) => item.id === event.target.value,
                  );
                  if (option) setValue("amount", option.remaining, { shouldValidate: true });
                },
              })}
            >
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.customer_name} — {option.invoice_number} — sisa{" "}
                  {formatRupiah(option.remaining)}
                </option>
              ))}
            </Select>
            <FieldError message={errors.transactionId?.message} />
          </div>

          <div>
            <Label htmlFor="amount">Nominal pembayaran</Label>
            <CurrencyInput
              id="amount"
              value={Number(amount) || 0}
              onChange={(value) => setValue("amount", value, { shouldValidate: true })}
              aria-invalid={!!errors.amount}
            />
            <FieldError message={errors.amount?.message} />
            {selected ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setValue("amount", selected.remaining, { shouldValidate: true })
                  }
                  className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-semibold text-stone-600 hover:bg-stone-200"
                >
                  Lunasi {formatRupiah(selected.remaining)}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setValue("amount", Math.floor(selected.remaining / 2), {
                      shouldValidate: true,
                    })
                  }
                  className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-semibold text-stone-600 hover:bg-stone-200"
                >
                  Setengah
                </button>
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="method">Metode</Label>
              <Select id="method" {...register("method")}>
                <option value="tunai">Tunai</option>
                <option value="transfer">Transfer</option>
                <option value="lainnya">Lainnya</option>
              </Select>
              <FieldError message={errors.method?.message} />
            </div>
            <div>
              <Label htmlFor="paidAt">Tanggal bayar</Label>
              <Input id="paidAt" type="date" {...register("paidAt")} />
              <FieldError message={errors.paidAt?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="note">Catatan (opsional)</Label>
            <Textarea
              id="note"
              rows={3}
              placeholder="Contoh: transfer BCA a.n. Sari"
              {...register("note")}
            />
            <FieldError message={errors.note?.message} />
          </div>
        </CardBody>
      </Card>

      <Card className="lg:sticky lg:top-6">
        <CardHeader title="Ringkasan" />
        <CardBody className="space-y-3">
          {selected ? (
            <>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-stone-500">Pelanggan</span>
                <span className="max-w-[60%] truncate text-right font-semibold text-stone-800">
                  {selected.customer_name}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-stone-500">Invoice</span>
                <span className="font-medium text-stone-700">{selected.invoice_number}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-stone-500">Total kasbon</span>
                <span className="font-medium text-stone-700">
                  {formatRupiah(selected.total)}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-stone-500">Sisa saat ini</span>
                <span className="font-semibold text-amber-700">
                  {formatRupiah(selected.remaining)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-stone-100 pt-2">
                <span className="text-xs font-semibold text-stone-700">Sisa setelah bayar</span>
                <span className="text-sm font-bold text-stone-900">
                  {formatRupiah(
                    Math.max(0, selected.remaining - (Number(amount) || 0)),
                  )}
                </span>
              </div>
            </>
          ) : null}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan pembayaran"}
          </Button>
          <ButtonLink
            href={selected ? `/transactions/${selected.id}` : "/transactions"}
            variant="secondary"
            className="w-full"
          >
            Batal
          </ButtonLink>
        </CardBody>
      </Card>
    </form>
  );
}
