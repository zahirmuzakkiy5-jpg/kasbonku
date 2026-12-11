import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  IconArrowLeft,
  IconFileText,
  IconPlus,
  IconReceipt,
  IconWallet,
} from "@/components/icons";
import { PaymentDialog } from "@/components/payments/payment-dialog";
import { VoidPaymentButton } from "@/components/payments/void-payment-button";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { getTransactionDetail } from "@/lib/data";
import {
  formatDateId,
  formatLongDateId,
  formatQuantity,
  formatRupiah,
  isOverdue,
  paymentMethodLabel,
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
  const detail = await getTransactionDetail(supabase, user.id, id);
  return { title: detail ? detail.customer.name : "Kasbon" };
}

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const detail = await getTransactionDetail(supabase, user.id, id);
  if (!detail) notFound();

  const { transaction, customer, invoice, items, payments } = detail;
  const remaining = remainingAmount(transaction.total, transaction.paid_amount);
  const activePayments = payments.filter((payment) => !payment.voided_at);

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
        eyebrow={invoice.invoice_number}
        title={customer.name}
        description={`Kasbon tanggal ${formatLongDateId(transaction.transaction_date)}${
          transaction.due_date
            ? ` · jatuh tempo ${formatLongDateId(transaction.due_date)}`
            : " · tanpa jatuh tempo"
        }`}
        actions={
          <>
            <ButtonLink href={`/invoices/${invoice.id}`} variant="secondary">
              <IconFileText className="h-4 w-4" />
              Invoice
            </ButtonLink>
            {remaining > 0 ? (
              <PaymentDialog
                transactionId={transaction.id}
                remaining={remaining}
                invoiceNumber={invoice.invoice_number}
                buttonLabel="Catat pembayaran"
              />
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={transaction.status} dueDate={transaction.due_date} />
        {isOverdue(transaction.due_date, transaction.status) ? (
          <span className="text-xs font-medium text-red-600">
            Melewati jatuh tempo {formatDateId(transaction.due_date)}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader
              title="Item kasbon"
              description={`${items.length} item · ${invoice.invoice_number}`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50/60 text-[10px] tracking-wider text-stone-400 uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-bold sm:px-5">
                      Item
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-bold">
                      Qty
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-bold">
                      Harga
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right font-bold sm:px-5">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 sm:px-5">{item.description}</td>
                      <td className="px-3 py-3 text-right text-stone-500 tabular-nums">
                        {formatQuantity(item.quantity)}
                      </td>
                      <td className="px-3 py-3 text-right text-stone-500 tabular-nums">
                        {formatRupiah(item.unit_price)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-stone-800 tabular-nums sm:px-5">
                        {formatRupiah(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-stone-100 bg-stone-50/40 px-4 py-3 sm:px-5">
              <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Subtotal</dt>
                  <dd className="font-medium text-stone-800">{formatRupiah(transaction.subtotal)}</dd>
                </div>
                {transaction.discount > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Diskon</dt>
                    <dd className="font-medium text-red-600">
                      -{formatRupiah(transaction.discount)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 border-t border-stone-200 pt-1.5">
                  <dt className="font-semibold text-stone-900">Total</dt>
                  <dd className="font-bold text-stone-900">{formatRupiah(transaction.total)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Sudah dibayar</dt>
                  <dd className="font-medium text-emerald-700">{formatRupiah(transaction.paid_amount)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Sisa</dt>
                  <dd className="font-bold text-amber-700">{formatRupiah(remaining)}</dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Riwayat pembayaran"
              description="Pembayaran sebagian dan pelunasan tercatat di sini."
              action={
                remaining > 0 ? (
                  <PaymentDialog
                    transactionId={transaction.id}
                    remaining={remaining}
                    invoiceNumber={invoice.invoice_number}
                    buttonLabel="Tambah"
                    variant="secondary"
                  />
                ) : null
              }
            />
            {payments.length === 0 ? (
              <EmptyState
                icon={<IconWallet className="h-5 w-5" />}
                title="Belum ada pembayaran"
                description="Catat pembayaran pertama untuk kasbon ini."
              />
            ) : (
              <ul className="divide-y divide-stone-100">
                {payments.map((payment) => (
                  <li
                    key={payment.id}
                    className={`flex items-start gap-3 px-4 py-3 sm:px-5 ${
                      payment.voided_at ? "opacity-60" : ""
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        payment.voided_at
                          ? "bg-stone-100 text-stone-400"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      <IconWallet className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            payment.voided_at ? "text-stone-400 line-through" : "text-stone-900"
                          }`}
                        >
                          {formatRupiah(payment.amount)}
                        </p>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                          {paymentMethodLabel(payment.method)}
                        </span>
                        {payment.voided_at ? (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                            Void
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        {formatDateId(payment.paid_at)}
                        {payment.note ? ` · ${payment.note}` : ""}
                      </p>
                      {payment.void_reason ? (
                        <p className="mt-1 text-[11px] text-red-500">
                          Alasan void: {payment.void_reason}
                        </p>
                      ) : null}
                    </div>
                    {!payment.voided_at ? (
                      <VoidPaymentButton paymentId={payment.id} />
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-stone-100 px-4 py-2.5 text-[11px] text-stone-400 sm:px-5">
              {activePayments.length} pembayaran aktif
            </div>
          </Card>

          {transaction.notes ? (
            <Card>
              <CardHeader title="Catatan kasbon" />
              <CardBody>
                <p className="text-sm leading-6 whitespace-pre-line text-stone-700">
                  {transaction.notes}
                </p>
              </CardBody>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Ringkasan" />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-500">Status</span>
                <StatusBadge status={transaction.status} dueDate={transaction.due_date} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-500">Total</span>
                <span className="text-sm font-bold text-stone-900">
                  {formatRupiah(transaction.total)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-500">Dibayar</span>
                <span className="text-sm font-semibold text-emerald-700">
                  {formatRupiah(transaction.paid_amount)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-stone-100 pt-2">
                <span className="text-xs font-semibold text-stone-700">Sisa utang</span>
                <span className="text-base font-bold text-amber-700">
                  {formatRupiah(remaining)}
                </span>
              </div>
              {remaining > 0 ? (
                <PaymentDialog
                  transactionId={transaction.id}
                  remaining={remaining}
                  invoiceNumber={invoice.invoice_number}
                  buttonLabel="Catat pembayaran"
                />
              ) : (
                <div className="rounded-xl bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
                  Kasbon sudah lunas
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Pelanggan" />
            <CardBody>
              <Link
                href={`/customers/${customer.id}`}
                className="flex items-center gap-3 rounded-xl p-2 -m-2 hover:bg-stone-50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-900">{customer.name}</p>
                  <p className="truncate text-[11px] text-stone-400">
                    {customer.phone || "Lihat profil pelanggan"}
                  </p>
                </div>
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Informasi invoice" />
            <CardBody className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Nomor</span>
                <Link
                  href={`/invoices/${invoice.id}`}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  {invoice.invoice_number}
                </Link>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Terbit</span>
                <span className="font-medium text-stone-700">{formatDateId(invoice.issue_date)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Jatuh tempo</span>
                <span className="font-medium text-stone-700">
                  {invoice.due_date ? formatDateId(invoice.due_date) : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Item</span>
                <span className="font-medium text-stone-700">{items.length}</span>
              </div>
            </CardBody>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <ButtonLink href={`/invoices/${invoice.id}`} variant="secondary" className="w-full">
              <IconReceipt className="h-4 w-4" />
              Invoice
            </ButtonLink>
            <ButtonLink
              href={`/transactions/new?customer=${customer.id}`}
              variant="secondary"
              className="w-full"
            >
              <IconPlus className="h-4 w-4" />
              Baru
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
