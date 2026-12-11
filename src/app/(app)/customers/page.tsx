import type { Metadata } from "next";
import Link from "next/link";
import { AddCustomerButton } from "@/components/customers/customer-dialogs";
import { IconChevronRight, IconSearch, IconUsers } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { requireUser } from "@/lib/auth";
import { listCustomers } from "@/lib/data";
import { cn, formatRupiah, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Pelanggan" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; arsip?: string }>;
}) {
  const [{ user, supabase }, params] = await Promise.all([requireUser(), searchParams]);
  const query = (params.q ?? "").trim();
  const archived = params.arsip === "1";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const result = await listCustomers(supabase, user.id, {
    query,
    page,
    pageSize: PAGE_SIZE,
    archived,
  });

  const paginationParams = {
    q: query || undefined,
    arsip: archived ? "1" : undefined,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Buku pelanggan"
        title="Pelanggan"
        description="Simpan data pelanggan dan pantau saldo piutangnya."
        actions={<AddCustomerButton />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form action="/customers" method="get" className="relative w-full sm:max-w-sm">
          {archived ? <input type="hidden" name="arsip" value="1" /> : null}
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input
            name="q"
            defaultValue={query}
            placeholder="Cari nama, telepon, atau alamat…"
            className="pl-9"
            aria-label="Cari pelanggan"
          />
        </form>

        <div className="inline-flex w-fit rounded-xl border border-stone-200 bg-white p-1">
          <Link
            href="/customers"
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold",
              !archived ? "bg-teal-700 text-white" : "text-stone-600 hover:bg-stone-100",
            )}
          >
            Aktif
          </Link>
          <Link
            href="/customers?arsip=1"
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold",
              archived ? "bg-teal-700 text-white" : "text-stone-600 hover:bg-stone-100",
            )}
          >
            Diarsipkan
          </Link>
        </div>
      </div>

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <EmptyState
            icon={<IconUsers className="h-5 w-5" />}
            title={query ? "Pelanggan tidak ditemukan" : archived ? "Belum ada arsip" : "Belum ada pelanggan"}
            description={
              query
                ? "Coba kata kunci lain atau periksa ejaan pencarian."
                : archived
                  ? "Pelanggan yang diarsipkan akan muncul di sini."
                  : "Tambahkan pelanggan pertama Anda untuk mulai mencatat kasbon."
            }
            action={
              !query && !archived ? (
                <AddCustomerButton label="Tambah pelanggan pertama" />
              ) : null
            }
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {result.items.map((customer) => (
              <li key={customer.id}>
                <Link
                  href={`/customers/${customer.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-stone-50 sm:px-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800">
                    {initials(customer.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-stone-900">
                        {customer.name}
                      </p>
                      {customer.archived_at ? (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                          Diarsipkan
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-stone-400">
                      {customer.phone || "Tanpa nomor telepon"}
                      {customer.address ? ` · ${customer.address}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        "text-sm font-bold tabular-nums",
                        customer.balance > 0 ? "text-amber-700" : "text-stone-400",
                      )}
                    >
                      {formatRupiah(customer.balance)}
                    </p>
                    <p className="text-[10px] text-stone-400">
                      {customer.transaction_count} kasbon
                    </p>
                  </div>
                  <IconChevronRight className="h-4 w-4 shrink-0 text-stone-300" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination
          pathname="/customers"
          params={paginationParams}
          page={page}
          pageSize={PAGE_SIZE}
          total={result.total}
        />
      </Card>
    </div>
  );
}
