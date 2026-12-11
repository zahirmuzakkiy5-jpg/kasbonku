import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerActions } from "@/components/customers/customer-dialogs";
import {
  IconArrowLeft,
  IconCalendar,
  IconMapPin,
  IconPhone,
  IconPlus,
  IconReceipt,
} from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { getCustomer, getCustomerBalances, getCustomerTransactions } from "@/lib/data";
import {
  formatDateId,
  formatRupiah,
  initials,
  isOverdue,
  remainingAmount,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const customer = await getCustomer(supabase, user.id, id);
  return { title: customer?.name ?? "Pelanggan" };
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const customer = await getCustomer(supabase, user.id, id);
  if (!customer) notFound();

  const [transactions, balances] = await Promise.all([
    getCustomerTransactions(supabase, user.id, customer.id),
    getCustomerBalances(supabase, user.id, [customer.id]),
  ]);

  const balance = balances.get(customer.id)?.balance ?? 0;
  const totalBilled = transactions.reduce((sum, transaction) => sum + transaction.total, 0);
  const totalPaid = transactions.reduce((sum, transaction) => sum + transaction.paid_amount, 0);

  return (
    <div className="space-y-5">
      <Link
        href="/customers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-teal-700"
      >
        <IconArrowLeft className="h-3.5 w-3.5" />
        Kembali ke pelanggan
      </Link>

      {customer.archived_at ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Pelanggan ini sedang diarsipkan. Aktifkan kembali untuk membuat kasbon baru.
        </div>
      ) : null}

      <PageHeader
        eyebrow="Detail pelanggan"
        title={customer.name}
        description={
          customer.phone || customer.address
            ? [customer.phone, customer.address].filter(Boolean).join(" · ")
            : "Belum ada informasi kontak."
        }
        actions={
          <>
            {!customer.archived_at ? (
              <ButtonLink href={`/transactions/new?customer=${customer.id}`}>
                <IconPlus className="h-4 w-4" />
                Kasbon baru
              </ButtonLink>
            ) : null}
            <CustomerActions customer={customer} />
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium text-stone-500">Saldo piutang</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{formatRupiah(balance)}</p>
          <p className="mt-1 text-[11px] text-stone-400">Sisa dari kasbon aktif</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-stone-500">Total kasbon</p>
          <p className="mt-2 text-2xl font-bold text-stone-900">{formatRupiah(totalBilled)}</p>
          <p className="mt-1 text-[11px] text-stone-400">{transactions.length} transaksi</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-stone-500">Sudah dibayar</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{formatRupiah(totalPaid)}</p>
          <p className="mt-1 text-[11px] text-stone-400">Akumulasi pembayaran</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Riwayat kasbon"
            description="Transaksi atas nama pelanggan ini."
            action={
              <span className="text-xs font-medium text-stone-400">
                {transactions.length} transaksi
              </span>
            }
          />
          {transactions.length === 0 ? (
            <EmptyState
              icon={<IconReceipt className="h-5 w-5" />}
              title="Belum ada kasbon"
              description="Buat kasbon pertama untuk pelanggan ini."
              action={
                !customer.archived_at ? (
                  <ButtonLink href={`/transactions/new?customer=${customer.id}`} size="sm">
                    <IconPlus className="h-3.5 w-3.5" />
                    Buat kasbon
                  </ButtonLink>
                ) : null
              }
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {transactions.map((transaction) => {
                const remaining = remainingAmount(
                  transaction.total,
                  transaction.paid_amount,
                );
                return (
                  <li key={transaction.id}>
                    <Link
                      href={`/transactions/${transaction.id}`}
                      className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-stone-50 sm:flex-row sm:items-center sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-stone-900">
                            {transaction.invoice_number}
                          </p>
                          <StatusBadge
                            status={transaction.status}
                            dueDate={transaction.due_date}
                          />
                        </div>
                        <p className="mt-0.5 text-[11px] text-stone-400">
                          {formatDateId(transaction.transaction_date)}
                          {transaction.due_date
                            ? ` · Jatuh tempo ${formatDateId(transaction.due_date)}`
                            : ""}
                          {isOverdue(transaction.due_date, transaction.status)
                            ? " · Terlambat"
                            : ""}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-bold text-stone-900">
                          {formatRupiah(transaction.total)}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          Sisa {formatRupiah(remaining)}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Informasi pelanggan" />
            <CardBody className="space-y-3">
              <div className="flex items-start gap-2.5">
                <IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                <div>
                  <p className="text-[11px] font-medium text-stone-400">Telepon</p>
                  <p className="text-sm text-stone-800">{customer.phone || "-"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                <div>
                  <p className="text-[11px] font-medium text-stone-400">Alamat</p>
                  <p className="text-sm whitespace-pre-line text-stone-800">
                    {customer.address || "-"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                <div>
                  <p className="text-[11px] font-medium text-stone-400">Terdaftar</p>
                  <p className="text-sm text-stone-800">{formatDateId(customer.created_at)}</p>
                </div>
              </div>
              {customer.notes ? (
                <div className="rounded-xl bg-stone-50 p-3">
                  <p className="text-[11px] font-medium text-stone-400">Catatan</p>
                  <p className="mt-1 text-xs leading-5 whitespace-pre-line text-stone-700">
                    {customer.notes}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-xs font-bold text-stone-600">
                {initials(customer.name)}
              </span>
              <div>
                <p className="text-xs font-semibold text-stone-800">{customer.name}</p>
                <p className="text-[11px] text-stone-400">
                  {customer.archived_at ? "Diarsipkan" : "Pelanggan aktif"}
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
