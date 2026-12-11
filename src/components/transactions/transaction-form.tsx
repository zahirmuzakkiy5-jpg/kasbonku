"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type FieldPath,
} from "react-hook-form";
import { z } from "zod";
import { IconPlus, IconTrash } from "@/components/icons";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { createTransactionAction } from "@/lib/actions/transactions";
import { formatNumber, formatRupiah, todayJakarta } from "@/lib/format";
import { calculateTotals, lineTotal } from "@/lib/invoice";
import { transactionSchema } from "@/lib/validation";

type FormValues = z.input<typeof transactionSchema>;
type FormOutput = z.output<typeof transactionSchema>;

export function TransactionForm({
  customers,
  defaultCustomerId,
}: {
  customers: Array<{ id: string; name: string; phone: string | null }>;
  defaultCustomerId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      idempotencyKey: "",
      customerId: defaultCustomerId ?? "",
      transactionDate: todayJakarta(),
      dueDate: "",
      discount: 0,
      notes: "",
      items: [{ description: "", quantity: 1, unit_price: 0 }],
    },
  });

  useEffect(() => {
    setValue("idempotencyKey", crypto.randomUUID(), { shouldValidate: false });
  }, [setValue]);

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = useWatch({ control, name: "items" });
  const watchedDiscount = useWatch({ control, name: "discount" });
  const items = (watchedItems ?? []).map((item) => ({
    description: item?.description ?? "",
    quantity: Number(item?.quantity) || 0,
    unit_price: Number(item?.unit_price) || 0,
  }));
  const totals = calculateTotals(items, Number(watchedDiscount) || 0);

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await createTransactionAction(values);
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
        toast.error("Kasbon gagal dibuat", result.message);
        return;
      }

      toast.success("Kasbon berhasil dibuat", `Invoice ${result.data?.invoiceNumber ?? ""}`);
      router.push(`/invoices/${result.data?.invoiceId}?created=1`);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {errors.root?.message ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {errors.root.message}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Informasi kasbon" description="Pelanggan dan tanggal transaksi." />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="customerId">Pelanggan</Label>
                <Select
                  id="customerId"
                  aria-invalid={!!errors.customerId}
                  aria-describedby={errors.customerId ? "customer-error" : undefined}
                  {...register("customerId")}
                >
                  <option value="">Pilih pelanggan</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.phone ? ` — ${customer.phone}` : ""}
                    </option>
                  ))}
                </Select>
                <FieldError id="customer-error" message={errors.customerId?.message} />
              </div>

              <div>
                <Label htmlFor="transactionDate">Tanggal transaksi</Label>
                <Input
                  id="transactionDate"
                  type="date"
                  aria-invalid={!!errors.transactionDate}
                  {...register("transactionDate")}
                />
                <FieldError message={errors.transactionDate?.message} />
              </div>

              <div>
                <Label htmlFor="dueDate">Jatuh tempo (opsional)</Label>
                <Input
                  id="dueDate"
                  type="date"
                  aria-invalid={!!errors.dueDate}
                  {...register("dueDate")}
                />
                <FieldError message={errors.dueDate?.message} />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="notes">Catatan (opsional)</Label>
                <Textarea
                  id="notes"
                  rows={2}
                  placeholder="Catatan untuk pelanggan atau internal"
                  {...register("notes")}
                />
                <FieldError message={errors.notes?.message} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Item kasbon"
              description="Tambahkan barang atau jasa yang dibeli."
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => append({ description: "", quantity: 1, unit_price: 0 })}
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  Item
                </Button>
              }
            />
            <CardBody className="space-y-3">
              {fields.map((field, index) => {
                const item = items[index];
                return (
                  <div
                    key={field.id}
                    className="rounded-xl border border-stone-200 bg-stone-50/50 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <Label htmlFor={`item-desc-${index}`}>Deskripsi</Label>
                        <Input
                          id={`item-desc-${index}`}
                          placeholder="Contoh: Beras 5 kg"
                          aria-invalid={!!errors.items?.[index]?.description}
                          {...register(`items.${index}.description`)}
                        />
                        <FieldError message={errors.items?.[index]?.description?.message} />
                      </div>
                      <button
                        type="button"
                        onClick={() => (fields.length > 1 ? remove(index) : null)}
                        disabled={fields.length <= 1}
                        className="mt-6 rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label={`Hapus item ${index + 1}`}
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor={`item-qty-${index}`}>Jumlah</Label>
                        <Input
                          id={`item-qty-${index}`}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          step="0.01"
                          aria-invalid={!!errors.items?.[index]?.quantity}
                          {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                        />
                        <FieldError message={errors.items?.[index]?.quantity?.message} />
                      </div>
                      <div>
                        <Label htmlFor={`item-price-${index}`}>Harga satuan</Label>
                        <Controller
                          control={control}
                          name={`items.${index}.unit_price`}
                          render={({ field: priceField }) => (
                            <CurrencyInput
                              id={`item-price-${index}`}
                              value={Number(priceField.value) || 0}
                              onChange={priceField.onChange}
                              aria-invalid={!!errors.items?.[index]?.unit_price}
                            />
                          )}
                        />
                        <FieldError message={errors.items?.[index]?.unit_price?.message} />
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-2 text-xs">
                      <span className="text-stone-500">
                        {formatNumber(item?.quantity ?? 0)} ×{" "}
                        {formatRupiah(item?.unit_price ?? 0)}
                      </span>
                      <span className="font-bold text-stone-800">
                        {formatRupiah(lineTotal(item?.quantity ?? 0, item?.unit_price ?? 0))}
                      </span>
                    </div>
                  </div>
                );
              })}
              <FieldError message={errors.items?.root?.message ?? errors.items?.message} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <Card>
            <CardHeader title="Ringkasan" />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-500">Subtotal</span>
                <span className="font-semibold text-stone-800">
                  {formatRupiah(totals.subtotal)}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="discount" className="mb-0">
                    Diskon
                  </Label>
                  <Controller
                    control={control}
                    name="discount"
                    render={({ field }) => (
                      <CurrencyInput
                        id="discount"
                        className="w-32"
                        value={Number(field.value) || 0}
                        onChange={field.onChange}
                        aria-invalid={!!errors.discount}
                      />
                    )}
                  />
                </div>
                <FieldError message={errors.discount?.message} />
              </div>
              <div className="flex items-center justify-between border-t border-stone-200 pt-3">
                <span className="text-sm font-semibold text-stone-900">Total</span>
                <span className="text-xl font-bold text-teal-800">
                  {formatRupiah(totals.total)}
                </span>
              </div>
              <p className="text-[11px] leading-4 text-stone-400">
                Invoice dibuat otomatis dengan nomor unik. Status awal belum lunas.
              </p>
              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={pending || fields.length === 0}
              >
                {pending ? "Menyimpan kasbon…" : "Simpan & buat invoice"}
              </Button>
              <ButtonLink
                href="/transactions"
                variant="secondary"
                className="w-full"
                aria-disabled={pending}
              >
                Batal
              </ButtonLink>
            </CardBody>
          </Card>
        </div>
      </div>
    </form>
  );
}
