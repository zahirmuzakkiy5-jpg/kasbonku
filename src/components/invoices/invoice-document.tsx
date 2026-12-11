import { StatusBadge } from "@/components/ui/badge";
import { formatDateId, formatQuantity, formatRupiah, paymentMethodLabel, remainingAmount } from "@/lib/format";
import type { Invoice, InvoiceItem, Payment, Transaction } from "@/lib/types";

export function InvoiceDocument({
  invoice,
  transaction,
  items,
  payments,
  compact = false,
}: {
  invoice: Invoice;
  transaction: Transaction;
  items: InvoiceItem[];
  payments: Payment[];
  compact?: boolean;
}) {
  const remaining = remainingAmount(transaction.total, transaction.paid_amount);
  const activePayments = payments.filter((payment) => !payment.voided_at);

  return (
    <article
      className={`print-sheet mx-auto w-full max-w-[820px] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm ${
        compact ? "print-sheet" : ""
      }`}
    >
      <div className="h-1.5 bg-gradient-to-r from-teal-700 via-teal-500 to-emerald-400" />
      <div className="p-5 sm:p-8">
        <header className="flex flex-col gap-5 border-b border-stone-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-sm font-black text-white">
              {invoice.business_name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-stone-900">
                {invoice.business_name}
              </h1>
              {invoice.business_address ? (
                <p className="mt-0.5 max-w-xs text-xs leading-5 whitespace-pre-line text-stone-500">
                  {invoice.business_address}
                </p>
              ) : null}
              {invoice.business_phone ? (
                <p className="text-xs text-stone-500">{invoice.business_phone}</p>
              ) : null}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-bold tracking-[0.2em] text-teal-700 uppercase">
              Invoice
            </p>
            <p className="mt-1 text-base font-bold text-stone-900">{invoice.invoice_number}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500 sm:justify-end">
              <span>Terbit: {formatDateId(invoice.issue_date)}</span>
              <span>
                Jatuh tempo: {invoice.due_date ? formatDateId(invoice.due_date) : "-"}
              </span>
            </div>
          </div>
        </header>

        <section className="grid gap-5 border-b border-stone-200 py-5 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-stone-400 uppercase">
              Ditagihkan kepada
            </p>
            <p className="mt-1.5 text-sm font-bold text-stone-900">{invoice.customer_name}</p>
            {invoice.customer_phone ? (
              <p className="mt-0.5 text-xs text-stone-500">{invoice.customer_phone}</p>
            ) : null}
            {invoice.customer_address ? (
              <p className="mt-0.5 text-xs leading-5 whitespace-pre-line text-stone-500">
                {invoice.customer_address}
              </p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-bold tracking-[0.16em] text-stone-400 uppercase">
              Status pembayaran
            </p>
            <div className="mt-1.5 sm:flex sm:justify-end">
              <StatusBadge status={transaction.status} dueDate={transaction.due_date} />
            </div>
            <p className="mt-2 text-xs text-stone-500">
              Sisa utang:{" "}
              <span className="font-bold text-stone-900">{formatRupiah(remaining)}</span>
            </p>
          </div>
        </section>

        <section className="py-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-[9px] tracking-wider text-stone-400 uppercase">
                  <th scope="col" className="py-2 pr-3 font-bold">
                    Deskripsi
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Qty
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Harga
                  </th>
                  <th scope="col" className="py-2 pl-3 text-right font-bold">
                    Jumlah
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 text-stone-800">{item.description}</td>
                    <td className="px-2 py-2.5 text-right text-stone-500 tabular-nums">
                      {formatQuantity(item.quantity)}
                    </td>
                    <td className="px-2 py-2.5 text-right text-stone-500 tabular-nums">
                      {formatRupiah(item.unit_price)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-semibold text-stone-800 tabular-nums">
                      {formatRupiah(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-5 border-t border-stone-200 pt-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm text-[11px] leading-5 text-stone-500">
            {invoice.notes ? (
              <>
                <p className="text-[10px] font-bold tracking-[0.16em] text-stone-400 uppercase">
                  Catatan
                </p>
                <p className="mt-1 whitespace-pre-line">{invoice.notes}</p>
              </>
            ) : (
              <p>Terima kasih telah berbelanja. Simpan invoice ini sebagai bukti transaksi.</p>
            )}
          </div>
          <dl className="w-full shrink-0 space-y-1.5 text-xs sm:w-64">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Subtotal</dt>
              <dd className="font-medium text-stone-800 tabular-nums">
                {formatRupiah(transaction.subtotal)}
              </dd>
            </div>
            {transaction.discount > 0 ? (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Diskon</dt>
                <dd className="font-medium text-red-600 tabular-nums">
                  -{formatRupiah(transaction.discount)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-stone-200 pt-1.5">
              <dt className="font-bold text-stone-900">Total</dt>
              <dd className="font-bold text-stone-900 tabular-nums">
                {formatRupiah(transaction.total)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Sudah dibayar</dt>
              <dd className="font-medium text-emerald-700 tabular-nums">
                {formatRupiah(transaction.paid_amount)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 rounded-lg bg-amber-50 px-2 py-1.5">
              <dt className="font-semibold text-amber-800">Sisa</dt>
              <dd className="font-bold text-amber-800 tabular-nums">
                {formatRupiah(remaining)}
              </dd>
            </div>
          </dl>
        </section>

        {activePayments.length > 0 ? (
          <section className="print-break-avoid mt-5 border-t border-stone-200 pt-4">
            <p className="text-[10px] font-bold tracking-[0.16em] text-stone-400 uppercase">
              Riwayat pembayaran
            </p>
            <table className="mt-2 w-full text-left text-[11px]">
              <thead>
                <tr className="text-[9px] tracking-wider text-stone-400 uppercase">
                  <th scope="col" className="py-1 font-bold">Tanggal</th>
                  <th scope="col" className="py-1 font-bold">Metode</th>
                  <th scope="col" className="py-1 font-bold">Catatan</th>
                  <th scope="col" className="py-1 text-right font-bold">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {activePayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="py-1.5 text-stone-600">{formatDateId(payment.paid_at)}</td>
                    <td className="py-1.5 text-stone-600">{paymentMethodLabel(payment.method)}</td>
                    <td className="py-1.5 text-stone-500">{payment.note || "-"}</td>
                    <td className="py-1.5 text-right font-semibold text-stone-800 tabular-nums">
                      {formatRupiah(payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        <footer className="mt-6 flex flex-col gap-1 border-t border-stone-200 pt-3 text-[10px] text-stone-400 sm:flex-row sm:justify-between">
          <p>Invoice dibuat secara elektronik oleh KasbonKu.</p>
          <p>{invoice.invoice_number}</p>
        </footer>
      </div>
    </article>
  );
}
