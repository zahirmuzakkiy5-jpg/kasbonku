import type { Metadata } from "next";
import Link from "next/link";
import { AddCustomerButton } from "@/components/customers/customer-dialogs";
import { IconArrowLeft, IconUsers } from "@/components/icons";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import type { Customer } from "@/lib/types";

export const metadata: Metadata = { title: "Kasbon baru" };
export const dynamic = "force-dynamic";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>;
}) {
  const [{ user, supabase }, params] = await Promise.all([requireUser(), searchParams]);

  const { data } = await supabase
    .from("customers")
    .select("id, name, phone")
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("name")
    .limit(500);

  const customers = (data ?? []) as Array<Pick<Customer, "id" | "name" | "phone">>;
  const defaultCustomerId = customers.some((customer) => customer.id === params.customer)
    ? params.customer
    : undefined;

  return (
    <div className="space-y-5">
      <Link
        href="/transactions"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-teal-700"
      >
        <IconArrowLeft className="h-3.5 w-3.5" />
        Kembali ke kasbon
      </Link>

      <PageHeader
        eyebrow="Transaksi baru"
        title="Buat kasbon"
        description="Tambahkan item, atur diskon, dan invoice akan dibuat otomatis."
      />

      {customers.length === 0 ? (
        <Card>
          <EmptyState
            icon={<IconUsers className="h-5 w-5" />}
            title="Tambahkan pelanggan terlebih dahulu"
            description="Kasbon harus terhubung ke pelanggan. Buat data pelanggan terlebih dahulu."
            action={<AddCustomerButton label="Tambah pelanggan" />}
          />
        </Card>
      ) : (
        <TransactionForm
          customers={customers.map((customer) => ({
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
          }))}
          defaultCustomerId={defaultCustomerId}
        />
      )}
    </div>
  );
}
