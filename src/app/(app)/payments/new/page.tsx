import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, IconWallet } from "@/components/icons";
import { PaymentForm } from "@/components/payments/payment-form";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { getPaymentOptions } from "@/lib/data";

export const metadata: Metadata = { title: "Pembayaran baru" };
export const dynamic = "force-dynamic";

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ transaction?: string }>;
}) {
  const [{ user, supabase }, params] = await Promise.all([requireUser(), searchParams]);
  const options = await getPaymentOptions(supabase, user.id);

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
        eyebrow="Pembayaran"
        title="Catat pembayaran"
        description="Pembayaran penuh atau sebagian akan memperbarui status kasbon otomatis."
      />

      {options.length === 0 ? (
        <Card>
          <EmptyState
            icon={<IconWallet className="h-5 w-5" />}
            title="Tidak ada kasbon aktif"
            description="Semua kasbon sudah lunas atau belum ada kasbon yang dibuat."
            action={
              <ButtonLink href="/transactions/new" size="sm">
                Buat kasbon baru
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        <PaymentForm
          options={options}
          defaultTransactionId={params.transaction}
        />
      )}
    </div>
  );
}
