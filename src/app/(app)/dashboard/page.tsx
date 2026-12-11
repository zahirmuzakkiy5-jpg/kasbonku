import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowLeft,
  IconCalendar,
  IconClock,
  IconPlus,
  IconReceipt,
  IconTrendingUp,
  IconUsers,
  IconWallet,
} from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import {
  getDashboardSummary,
  getOutstandingTransactions,
  getRecentPayments,
} from "@/lib/data";
import { getPeriodRange, parsePeriod, periodOptions } from "@/lib/date-range";
import {
  cn,
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  initials,
  paymentMethodLabel,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import type { PeriodKey } from "@/lib/date-range";

export const metadata: Metadata = { title: "Dashboard" };

export const dynamic = "force-dynamic";

function periodHref(key: PeriodKey) {
  return `/dashboard?period=${key}`;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const [{ user, profile, supabase }, params] = await Promise.all([requireUser(), searchParams]);
  const period = parsePeriod(params.period);
  const range = getPeriodRange(period);

  const [summary, recentPayments, outstanding] = await Promise.all([
    getDashboardSummary(supabase, range.from, range.to),
    getRecentPayments(supabase, user.id, 5),
    getOutstandingTransactions(supabase, 5),
  ]);

  const collectionRate =
    summary.period_new_total > 0
      ? Math.min(100, Math.round((summary.period_paid_total / summary.period_new_total) * 100))
      : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={profile.business_name}
        title="Dashboard"
        description="Ringkasan piutang dan aktivitas usaha Anda."
        actions={
          <>
            <ButtonLink href="/customers" variant="secondary">
              <IconUsers className="h-4 w-4" />
              Pelanggan
            </ButtonLink>
            <ButtonLink href="/transactions/new">
              <IconPlus className="h-4 w-4" />
              Kasbon baru
            </ButtonLink>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-teal-900 p-4 text-white shadow-sm sm:col-span-2">
          <div
            className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-teal-400/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center gap-2 text-teal-100">
              <IconWallet className="h-4 w-4" />
              <span className="text-xs font-semibold tracking-wide">Total piutang aktif</span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight">
              {formatRupiah(summary.total_outstanding)}
            </p>
            <p className="mt-1 text-xs text-teal-200">
              Dari {summary.unpaid_count} kasbon yang belum lunas
            </p>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div>
                <p className="text-[10px] tracking-wide text-teal-200 uppercase">
                  Terkumpul periode ini
                </p>
                <p className="mt-0.5 text-sm font-bold text-teal-50">
                  {formatRupiah(summary.period_paid_total)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] tracking-wide text-teal-200 uppercase">
                  Kasbon periode ini
                </p>
                <p className="mt-0.5 text-sm font-bold text-teal-50">
                  {formatRupiah(summary.period_new_total)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-2">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Pelanggan aktif</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
                <IconUsers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-stone-900">{summary.customer_count}</p>
            <p className="mt-0.5 text-[11px] text-stone-400">Pelanggan terdaftar</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Belum lunas</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <IconClock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-stone-900">{summary.unpaid_count}</p>
            <p className="mt-0.5 text-[11px] text-stone-400">Perlu ditagih</p>
          </Card>
          <Card className="col-span-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-stone-500">Rasio pembayaran</p>
                <p className="mt-1 text-xl font-bold text-stone-900">{collectionRate}%</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <IconTrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100"
              role="progressbar"
              aria-valuenow={collectionRate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Rasio pembayaran periode ini"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${collectionRate}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-stone-400">
              {summary.period_transaction_count} kasbon pada {range.label.toLowerCase()}
            </p>
          </Card>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-200 bg-white p-1.5 shadow-sm">
        <span className="flex items-center gap-1.5 px-2 text-[11px] font-semibold text-stone-400">
          <IconCalendar className="h-3.5 w-3.5" />
          Periode
        </span>
        {periodOptions().map((option) => (
          <Link
            key={option.key}
            href={periodHref(option.key)}
            aria-current={period === option.key ? "page" : undefined}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
              period === option.key
                ? "bg-teal-700 text-white"
                : "text-stone-600 hover:bg-stone-100",
            )}
          >
            {option.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader
            title="Piutang terdekat"
            description="Kasbon yang perlu diprioritaskan."
            action={
              <Link
                href="/transactions?status=belum_lunas"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                Lihat semua
                <IconArrowLeft className="h-3 w-3 rotate-180" />
              </Link>
            }
          />
          {outstanding.length === 0 ? (
            <EmptyState
              icon={<IconReceipt className="h-5 w-5" />}
              title="Tidak ada piutang aktif"
              description="Semua kasbon sudah lunas. Kerja bagus!"
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {outstanding.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/transactions/${item.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-stone-50 sm:px-5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[10px] font-bold text-stone-600">
                      {initials(item.customer_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-stone-800">
                          {item.customer_name}
                        </p>
                        <StatusBadge status={item.status} dueDate={item.due_date} />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-stone-400">
                        {item.invoice_number}
                        {item.due_date
                          ? ` · Jatuh tempo ${formatDateId(item.due_date)}`
                          : " · Tanpa jatuh tempo"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-stone-900">
                        {formatRupiah(item.remaining)}
                      </p>
                      <p className="text-[10px] text-stone-400">sisa</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Pembayaran terbaru"
            description="Pembayaran yang baru dicatat."
            action={
              <Link
                href="/transactions"
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Lihat kasbon
              </Link>
            }
          />
          {recentPayments.length === 0 ? (
            <EmptyState
              icon={<IconWallet className="h-5 w-5" />}
              title="Belum ada pembayaran"
              description="Pembayaran pelanggan akan muncul di sini."
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                    <IconWallet className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-800">
                      {payment.customer_name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-stone-400">
                      {paymentMethodLabel(payment.method)}
                      {payment.invoice_number ? ` · ${payment.invoice_number}` : ""}
                      {` · ${formatDateTimeId(payment.paid_at)}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">
                      +{formatRupiah(payment.amount)}
                    </p>
                    <Link
                      href={`/transactions/${payment.transaction_id}`}
                      className="text-[10px] text-stone-400 hover:text-teal-700 hover:underline"
                    >
                      Detail
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="border-dashed bg-stone-50/60">
        <CardBody className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-stone-800">Butuh menagih pelanggan?</p>
            <p className="mt-0.5 text-xs text-stone-500">
              Catat pembayaran sebagian atau penuh langsung dari detail kasbon.
            </p>
          </div>
          <ButtonLink href="/transactions?status=belum_lunas" variant="secondary" size="sm">
            Lihat piutang
            <IconArrowLeft className="h-3.5 w-3.5 rotate-180" />
          </ButtonLink>
        </CardBody>
      </Card>
    </div>
  );
}
