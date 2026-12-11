"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CustomerForm } from "@/components/customers/customer-form";
import { IconEdit, IconTrash, IconUsers } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { archiveCustomerAction } from "@/lib/actions/customers";
import type { Customer } from "@/lib/types";

export function AddCustomerButton({ label = "Tambah pelanggan" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <IconUsers className="h-4 w-4" />
        {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Tambah pelanggan"
        description="Data pelanggan hanya dapat dilihat oleh akun Anda."
      >
        <CustomerForm onCancel={() => setOpen(false)} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}

export function CustomerActions({ customer }: { customer: Customer }) {
  const router = useRouter();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const toggleArchive = async () => {
    setPending(true);
    const result = await archiveCustomerAction({
      customerId: customer.id,
      archive: !customer.archived_at,
    });
    setPending(false);

    if (!result.ok) {
      toast.error("Gagal memperbarui", result.message);
      return;
    }

    toast.success(customer.archived_at ? "Pelanggan diaktifkan" : "Pelanggan diarsipkan");
    setArchiveOpen(false);
    router.refresh();
    if (!customer.archived_at) router.push("/customers");
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setEditOpen(true)}>
        <IconEdit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        variant={customer.archived_at ? "secondary" : "ghost"}
        onClick={() => setArchiveOpen(true)}
      >
        <IconTrash className="h-4 w-4" />
        {customer.archived_at ? "Aktifkan" : "Arsipkan"}
      </Button>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit pelanggan"
        description="Perubahan berlaku untuk transaksi baru. Invoice lama tetap memakai snapshot."
      >
        <CustomerForm
          customer={customer}
          onCancel={() => setEditOpen(false)}
          onSaved={() => setEditOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={toggleArchive}
        title={customer.archived_at ? "Aktifkan pelanggan?" : "Arsipkan pelanggan?"}
        description={
          customer.archived_at
            ? "Pelanggan akan muncul kembali di daftar aktif dan dapat dipilih pada kasbon baru."
            : "Pelanggan tidak akan muncul di daftar aktif. Data dan invoice lama tetap tersimpan. Arsip hanya dapat dilakukan jika tidak ada piutang aktif."
        }
        confirmLabel={customer.archived_at ? "Aktifkan" : "Arsipkan"}
        destructive={!customer.archived_at}
        pending={pending}
      />
    </div>
  );
}
