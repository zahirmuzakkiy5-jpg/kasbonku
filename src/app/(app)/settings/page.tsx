import type { Metadata } from "next";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsForm } from "@/components/settings/settings-form";
import { requireUser } from "@/lib/auth";
import { formatDateId } from "@/lib/format";
import { IconCheck } from "@/components/icons";

export const metadata: Metadata = { title: "Pengaturan" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { user, profile } = await requireUser();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Pengaturan"
        title="Usaha & akun"
        description="Atur identitas usaha yang akan tampil di invoice."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px] lg:items-start">
        <SettingsForm profile={profile} />

        <div className="space-y-4">
          <Card>
            <CardHeader title="Akun" />
            <CardBody className="space-y-3 text-xs">
              <div>
                <p className="text-[11px] font-medium text-stone-400">Email</p>
                <p className="mt-0.5 truncate font-semibold text-stone-800">{user.email}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-stone-400">Terdaftar</p>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {formatDateId(user.created_at)}
                </p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-2.5 text-[11px] leading-4 text-emerald-800">
                Akun Anda hanya dapat mengakses data usaha sendiri melalui Row Level Security.
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Yang perlu diperhatikan" />
            <CardBody className="space-y-2.5">
              {[
                "Perubahan identitas usaha hanya memengaruhi invoice baru.",
                "Invoice lama menyimpan snapshot nama, alamat, dan pelanggan.",
                "Prefix invoice sebaiknya tidak diubah terlalu sering.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2 text-[11px] leading-4 text-stone-500">
                  <IconCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  {item}
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
