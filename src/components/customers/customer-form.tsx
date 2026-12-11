"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createCustomerAction, updateCustomerAction } from "@/lib/actions/customers";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { customerSchema } from "@/lib/validation";
import type { Customer } from "@/lib/types";

type FormValues = z.input<typeof customerSchema>;

export function CustomerForm({
  customer,
  onSaved,
  onCancel,
}: {
  customer?: Customer;
  onSaved?: (id: string) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      address: customer?.address ?? "",
      notes: customer?.notes ?? "",
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = customer
        ? await updateCustomerAction({ ...values, id: customer.id })
        : await createCustomerAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (key in values) {
              setError(key as keyof FormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error("Gagal menyimpan", result.message);
        return;
      }

      toast.success(customer ? "Pelanggan diperbarui" : "Pelanggan ditambahkan");
      router.refresh();
      onSaved?.(result.data?.id ?? customer?.id ?? "");
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="customer-name">Nama pelanggan</Label>
        <Input
          id="customer-name"
          autoFocus
          placeholder="Contoh: Bu Sari"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "customer-name-error" : undefined}
          {...register("name")}
        />
        <FieldError id="customer-name-error" message={errors.name?.message} />
      </div>

      <div>
        <Label htmlFor="customer-phone">Nomor telepon (opsional)</Label>
        <Input
          id="customer-phone"
          type="tel"
          inputMode="tel"
          placeholder="0812 3456 7890"
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? "customer-phone-error" : undefined}
          {...register("phone")}
        />
        <FieldError id="customer-phone-error" message={errors.phone?.message} />
      </div>

      <div>
        <Label htmlFor="customer-address">Alamat (opsional)</Label>
        <Textarea
          id="customer-address"
          rows={2}
          placeholder="Alamat pelanggan"
          aria-invalid={!!errors.address}
          {...register("address")}
        />
        <FieldError message={errors.address?.message} />
      </div>

      <div>
        <Label htmlFor="customer-notes">Catatan (opsional)</Label>
        <Textarea
          id="customer-notes"
          rows={2}
          placeholder="Catatan internal, misalnya kebiasaan pembayaran"
          aria-invalid={!!errors.notes}
          {...register("notes")}
        />
        <FieldError message={errors.notes?.message} />
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {onCancel ? (
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            Batal
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : customer ? "Simpan perubahan" : "Tambah pelanggan"}
        </Button>
      </div>
    </form>
  );
}
