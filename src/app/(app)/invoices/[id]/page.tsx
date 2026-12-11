import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/invoices/invoice-document";
import {
  IconArrowLeft,
  IconDownload,
  IconFileText,
  IconReceipt,
} from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { getInvoiceDetail } from "@/lib/data";
import { formatDateId, formatRupiah, remainingAmount, statusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const detail = await getInvoiceDetail(supabase, user.id, id);
  return { title: detail?.invoice.invoice_number ?? "Invoice" };
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, supabase } = await requireUser();
  const detail = await getInvoiceDetail(supabase, user.id, id);
  if (!detail) notFound();

  const { invoice, transaction, items, payments } = detail;
  const remaining = remainingAmount(transaction.total, transaction.paid_amount);

  return (
    <div className="space-y-5">
      <Link
        href="/invoices"
        className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-teal-700"
      >
        <IconArrowLeft className="h-3.5 w-3.5" />
        Kembali ke invoice
      </Link>

      <div className="no-print">
        <PageHeader
          eyebrow={invoice.invoice_number}
          title={`Invoice ${invoice.customer_name}`}
          description={`Terbit ${formatDateId(invoice.issue_date)} · ${statusLabel(transaction.status)} · sisa ${formatRupiah(remaining)}`}
          actions={
            <>
              <ButtonLink href={`/invoices/${invoice.id}/print`} variant="secondary">
                <IconFileText className="h-4 w-4" />
                Halaman cetak
              </ButtonLink>
              <ButtonLink
                href={`/api/invoices/${invoice.id}/pdf`}
                target="_blank"
                rel="noreferrer"
              >
                <IconDownload className="h-4 w-4" />
                Unduh PDF
              </ButtonLink>
            </>
          }
        />
      </div>

      <InvoiceDocument
        invoice={invoice}
        transaction={transaction}
        items={items}
        payments={payments}
      />

      <div className="no-print flex flex-wrap justify-center gap-2">
        <ButtonLink href={`/transactions/${transaction.id}`} variant="secondary" size="sm">
          <IconReceipt className="h-3.5 w-3.5" />
          Detail kasbon
        </ButtonLink>
        <ButtonLink href={`/invoices/${invoice.id}/print`} variant="ghost" size="sm">
          Buka mode cetak
        </ButtonLink>
      </div>
    </div>
  );
}
