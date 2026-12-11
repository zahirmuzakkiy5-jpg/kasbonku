"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Label, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { voidPaymentAction } from "@/lib/actions/payments";

export function VoidPaymentButton({
  paymentId,
  label = "Batalkan",
}: {
  paymentId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const onConfirm = async () => {
    if (reason.trim().length < 3) {
      toast.error("Alasan wajib diisi", "Minimal 3 karakter.");
      return;
    }
    setPending(true);
    const result = await voidPaymentAction({ paymentId, reason });
    setPending(false);
    if (!result.ok) {
      toast.error("Gagal membatalkan pembayaran", result.message);
      return;
    }
    toast.success("Pembayaran dibatalkan", "Status kasbon telah dihitung ulang.");
    setOpen(false);
    setReason("");
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[11px] font-semibold text-stone-400 underline-offset-2 hover:text-red-600 hover:underline"
      >
        {label}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        title="Batalkan pembayaran?"
        description="Pembayaran tidak dihapus permanen. Data akan ditandai void dan status kasbon dihitung ulang."
        confirmLabel="Batalkan pembayaran"
        destructive
        pending={pending}
      >
        <Label htmlFor="void-reason">Alasan pembatalan</Label>
        <Textarea
          id="void-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Contoh: salah input nominal"
          rows={3}
        />
      </ConfirmDialog>
    </>
  );
}
