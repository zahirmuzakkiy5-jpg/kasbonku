import type { Metadata } from "next";
import Link from "next/link";
import { IconPlus, IconReceipt, IconSearch } from "@/components/icons";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { requireUser } from "@/lib/auth";
import { searchTransactions } from "@/lib/data";
import {
  formatDateId,
  formatRupiah,
  initials,
  isOverdue,
  parseRupiahInput,
  remainingAmount,
} from "@/lib/format";

export const metadata: Metadata = { title: "Kasbon" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    customer?: string;
    from?: string;
    to?: string;
    min?: string;
    max?: string;
    page?: string;
  }>;
}) {
  const [{ user, supabase }, params] = await Promise.all([requireUser(), searchParams]);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const search = (params.q ?? "").trim();
  const status = params.status === "belum_lunas" || params.status === "sebagian" || params.status === "lunas"
    ? params.status
    : "";
  const customerId = params.customer ?? "";
  const dateFrom = params.from ?? "";
  const dateTo = params.to ?? "";
  const minTotal = params.min ? parseRupiahInput(params.min) || null : null;
  const maxTotal = params.max ? parseRupiahInput(params.max) || null : null;

  const [result, { data: customersData }] = await Promise.all([
    searchTransactions(supabase, {
      search,
      status,
      customerId,
      dateFrom,
      dateTo,
      minTotal,
      maxTotal,
      page,
      pageSize: PAGE_SIZE,
    }),
    supabase
      .from("customers")
      .select("id, name")
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("name")
      .limit(200),
  ]);

  const customerOptions = (customersData ?? []) as Array<{ id: string; name: string }>;
  const hasFilter = Boolean(
    search || status || customerId || dateFrom || dateTo || minTotal || maxTotal,
  );

  const paginationParams = {
    q: search || undefined,
    status: status || undefined,
    customer: customerId || undefined,
    from: dateFrom || undefined,
    to: dateTo || undefined,
    min: minTotal ? String(minTotal) : undefined,
    max: maxTotal ? String(maxTotal) : undefined,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Buku kasbon"
        title="Kasbon & piutang"
        description="Semua transaksi kasbon, status pembayaran, dan sisa utang."
        actions={
          <ButtonLink href="/transactions/new">
            <IconPlus className="h-4 w-4" />
            Kasbon baru
          </ButtonLink>
        }
      />

      <Card>
        <form
          action="/transactions"
          method="get"
          className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <div className="sm:col-span-2">
            <Label htmlFor="filter-q">Cari</Label>
            <div className="relative">
              <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <Input
                id="filter-q"
                name="q"
                defaultValue={search}
                placeholder="Nama pelanggan, nomor invoice, atau catatan…"
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="filter-status">Status</Label>
            <Select id="filter-status" name="status" defaultValue={status}>
              <option value="">Semua status</option>
              <option value="belum_lunas">Belum lunas</option>
              <option value="sebagian">Dibayar sebagian</option>
              <option value="lunas">Lunas</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="filter-customer">Pelanggan</Label>
            <Select id="filter-customer" name="customer" defaultValue={customerId}>
              <option value="">Semua pelanggan</option>
              {customerOptions.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="filter-from">Dari tanggal</Label>
            <Input id="filter-from" name="from" type="date" defaultValue={dateFrom} />
          </div>
          <div>
            <Label htmlFor="filter-to">Sampai tanggal</Label>
            <Input id="filter-to" name="to" type="date" defaultValue={dateTo} />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-2">
            <div>
              <Label htmlFor="filter-min">Total minimum</Label>
              <Input
                id="filter-min"
                name="min"
                inputMode="numeric"
                defaultValue={minTotal ? formatRupiah(minTotal).replace("Rp", "").trim() : ""}
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="filter-max">Total maksimum</Label>
              <Input
                id="filter-max"
                name="max"
                inputMode="numeric"
                defaultValue={maxTotal ? formatRupiah(maxTotal).replace("Rp", "").trim() : ""}
                placeholder="Tanpa batas"
              />
            </div>
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Terapkan filter
            </button>
            {hasFilter ? (
              <Link
                href="/transactions"
                className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-stone-600 hover:bg-stone-100"
              >
                Reset
              </Link>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <EmptyState
            icon={<IconReceipt className="h-5 w-5" />}
            title={hasFilter ? "Tidak ada kasbon yang cocok" : "Belum ada kasbon"}
            description={
              hasFilter
                ? "Coba ubah filter atau kata kunci pencarian."
                : "Buat kasbon pertama dan invoice akan dibuat otomatis."
            }
            action={
              hasFilter ? (
                <ButtonLink href="/transactions" variant="secondary" size="sm">
                  Reset filter
                </ButtonLink>
              ) : (
                <ButtonLink href="/transactions/new" size="sm">
                  <IconPlus className="h-3.5 w-3.5" />
                  Buat kasbon
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <div className="hidden grid-cols-[1.4fr_1fr_9rem_9rem_7rem] gap-3 border-b border-stone-100 bg-stone-50/60 px-5 py-2.5 text-[10px] font-bold tracking-wider text-stone-400 uppercase lg:grid">
              <span>Pelanggan / Invoice</span>
              <span>Tanggal</span>
              <span>Status</span>
              <span className="text-right">Total / Sisa</span>
              <span className="text-right">Aksi</span>
            </div>
            <ul className="divide-y divide-stone-100">
              {result.items.map((transaction) => {
                const remaining = remainingAmount(
                  transaction.total,
                  transaction.paid_amount,
                );
                return (
                  <li
                    key={transaction.id}
                    className="px-4 py-3.5 transition-colors hover:bg-stone-50 sm:px-5 lg:grid lg:grid-cols-[1.4fr_1fr_9rem_9rem_7rem] lg:items-center lg:gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[10px] font-bold text-stone-600">
                        {initials(transaction.customer_name)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/transactions/${transaction.id}`}
                          className="truncate text-sm font-semibold text-stone-900 hover:text-teal-700 hover:underline"
                        >
                          {transaction.customer_name}
                        </Link>
                        <p className="mt-0.5 truncate text-[11px] text-stone-400">
                          {transaction.invoice_number}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pl-12 lg:mt-0 lg:block lg:pl-0">
                      <p className="text-xs text-stone-600">
                        {formatDateId(transaction.transaction_date)}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {transaction.due_date
                          ? isOverdue(transaction.due_date, transaction.status)
                            ? `Terlambat sejak ${formatDateId(transaction.due_date)}`
                            : `Jatuh tempo ${formatDateId(transaction.due_date)}`
                          : "Tanpa jatuh tempo"}
                      </p>
                    </div>

                    <div className="mt-2 pl-12 lg:mt-0 lg:pl-0">
                      <StatusBadge
                        status={transaction.status}
                        dueDate={transaction.due_date}
                      />
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-2 pl-12 lg:mt-0 lg:block lg:pl-0 lg:text-right">
                      <p className="text-sm font-bold text-stone-900">
                        {formatRupiah(transaction.total)}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        sisa {formatRupiah(remaining)}
                      </p>
                    </div>

                    <div className="mt-2 flex justify-end gap-2 pl-12 lg:mt-0 lg:pl-0">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-white"
                      >
                        Detail
                      </Link>
                      {transaction.status !== "lunas" ? (
                        <Link
                          href={`/payments/new?transaction=${transaction.id}`}
                          className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-800"
                        >
                          Bayar
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <Pagination
          pathname="/transactions"
          params={paginationParams}
          page={page}
          pageSize={PAGE_SIZE}
          total={result.total}
        />
      </Card>
    </div>
  );
}
