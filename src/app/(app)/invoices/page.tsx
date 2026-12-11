import type { Metadata } from "next";
import Link from "next/link";
import { IconFileText, IconSearch } from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { requireUser } from "@/lib/auth";
import { listInvoices } from "@/lib/data";
import { formatDateId, formatRupiah, initials, remainingAmount } from "@/lib/format";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const [{ user, supabase }, params] = await Promise.all([requireUser(), searchParams]);
  const query = (params.q ?? "").trim();
  const status = ["belum_lunas", "sebagian", "lunas"].includes(params.status ?? "")
    ? (params.status as string)
    : "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const result = await listInvoices(supabase, user.id, {
    query,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Dokumen"
        title="Invoice"
        description="Semua invoice yang dibuat dari transaksi kasbon."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form action="/invoices" method="get" className="relative w-full sm:max-w-md">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input
            name="q"
            defaultValue={query}
            placeholder="Cari nomor invoice atau nama pelanggan…"
            className="pl-9"
            aria-label="Cari invoice"
          />
        </form>
        <form action="/invoices" method="get" className="flex items-center gap-2">
          {query ? <input type="hidden" name="q" value={query} /> : null}
          <Select name="status" defaultValue={status} aria-label="Filter status invoice" className="w-auto">
            <option value="">Semua status</option>
            <option value="belum_lunas">Belum lunas</option>
            <option value="sebagian">Dibayar sebagian</option>
            <option value="lunas">Lunas</option>
          </Select>
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Filter
          </button>
        </form>
      </div>

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <EmptyState
            icon={<IconFileText className="h-5 w-5" />}
            title={query || status ? "Invoice tidak ditemukan" : "Belum ada invoice"}
            description={
              query || status
                ? "Coba ubah kata kunci atau filter status."
                : "Invoice dibuat otomatis saat Anda menyimpan kasbon baru."
            }
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {result.items.map((invoice) => {
              const remaining = remainingAmount(invoice.total, invoice.paid_amount);
              return (
                <li key={invoice.id}>
                  <Link
                    href={`/invoices/${invoice.id}`}
                    className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-stone-50 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[11px] font-bold text-teal-800">
                      {initials(invoice.customer_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-stone-900">
                          {invoice.invoice_number}
                        </p>
                        <StatusBadge
                          status={invoice.status}
                          dueDate={invoice.due_date_live}
                        />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-stone-400">
                        {invoice.customer_name} · terbit {formatDateId(invoice.issue_date)}
                        {invoice.due_date
                          ? ` · jatuh tempo ${formatDateId(invoice.due_date)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:block sm:text-right">
                      <p className="text-sm font-bold text-stone-900">
                        {formatRupiah(invoice.total)}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        sisa {formatRupiah(remaining)}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          pathname="/invoices"
          params={{ q: query || undefined, status: status || undefined }}
          page={page}
          pageSize={PAGE_SIZE}
          total={result.total}
        />
      </Card>
    </div>
  );
}
