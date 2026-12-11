import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/invoices/invoice-document";
import { PrintButton } from "@/components/invoices/print-button";
import { requireUser } from "@/lib/auth";
import { getInvoiceDetail } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Cetak invoice" };

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const detail = await getInvoiceDetail(supabase, user.id, id);
  if (!detail) notFound();

  return (
    <main className="min-h-dvh bg-stone-100 px-3 py-5 sm:px-6 sm:py-8 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[820px] flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <div className="flex gap-2">
          <Link
            href={`/invoices/${detail.invoice.id}`}
            className="inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold text-stone-600 hover:bg-stone-100"
          >
            Kembali
          </Link>
          <Link
            href={`/api/invoices/${detail.invoice.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold text-stone-600 hover:bg-stone-100"
          >
            Unduh PDF
          </Link>
        </div>
        <PrintButton />
      </div>

      <InvoiceDocument
        invoice={detail.invoice}
        transaction={detail.transaction}
        items={detail.items}
        payments={detail.payments}
      />

      <p className="no-print mx-auto mt-4 max-w-[820px] text-center text-[11px] text-stone-400">
        Gunakan dialog cetak untuk menyimpan sebagai PDF. Ukuran kertas A4.
      </p>
    </main>
  );
}
