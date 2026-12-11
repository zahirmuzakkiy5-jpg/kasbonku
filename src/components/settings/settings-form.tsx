"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FieldError, Hint, Input, Label, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { updateSettingsAction } from "@/lib/actions/settings";
import { settingsSchema } from "@/lib/validation";
import type { Profile } from "@/lib/types";

type FormValues = z.input<typeof settingsSchema>;
type FormOutput = z.output<typeof settingsSchema>;

export function SettingsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      businessName: profile.business_name,
      ownerName: profile.owner_name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      invoicePrefix: profile.invoice_prefix,
    },
  });

  const prefix = useWatch({ control, name: "invoicePrefix" }) || "INV";

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await updateSettingsAction(values);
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
        toast.error("Gagal menyimpan", result.message);
        return;
      }
      toast.success("Pengaturan disimpan");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {errors.root?.message ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errors.root.message}
        </p>
      ) : null}

      <Card>
        <CardHeader
          title="Identitas usaha"
          description="Dicetak pada invoice baru. Invoice lama tetap memakai snapshot saat dibuat."
        />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="businessName">Nama usaha</Label>
            <Input
              id="businessName"
              aria-invalid={!!errors.businessName}
              {...register("businessName")}
            />
            <FieldError message={errors.businessName?.message} />
          </div>
          <div>
            <Label htmlFor="ownerName">Nama pemilik</Label>
            <Input id="ownerName" {...register("ownerName")} />
            <FieldError message={errors.ownerName?.message} />
          </div>
          <div>
            <Label htmlFor="phone">Telepon</Label>
            <Input id="phone" type="tel" {...register("phone")} />
            <FieldError message={errors.phone?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address">Alamat</Label>
            <Textarea id="address" rows={3} {...register("address")} />
            <FieldError message={errors.address?.message} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Penomoran invoice"
          description="Nomor invoice unik per akun. Angka urut berjalan otomatis."
        />
        <CardBody className="space-y-4">
          <div className="sm:max-w-xs">
            <Label htmlFor="invoicePrefix">Prefix invoice</Label>
            <Input
              id="invoicePrefix"
              placeholder="INV"
              className="uppercase"
              maxLength={8}
              aria-invalid={!!errors.invoicePrefix}
              {...register("invoicePrefix")}
            />
            <Hint>2-8 karakter huruf/angka. Contoh: {prefix.toUpperCase()}-202612-0001</Hint>
            <FieldError message={errors.invoicePrefix?.message} />
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-600">
            Contoh nomor berikutnya:{" "}
            <span className="font-semibold text-stone-900">
              {prefix.toUpperCase()}-{new Date().toISOString().slice(0, 7).replace("-", "")}-0001
            </span>
          </div>
        </CardBody>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.refresh()}
          disabled={pending || !isDirty}
        >
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan pengaturan"}
        </Button>
      </div>
    </form>
  );
}
