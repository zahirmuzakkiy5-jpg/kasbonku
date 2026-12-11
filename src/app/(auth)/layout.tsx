import Link from "next/link";
import type { ReactNode } from "react";
import { IconCheck } from "@/components/icons";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-teal-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(circle at 15% 15%, rgba(45,212,191,.55), transparent 35%), radial-gradient(circle at 90% 85%, rgba(16,185,129,.35), transparent 40%)",
          }}
          aria-hidden="true"
        />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-sm font-black ring-1 ring-white/20">
              K
            </span>
            <span className="text-lg font-bold tracking-tight">KasbonKu</span>
          </Link>
          <h1 className="mt-16 max-w-md text-4xl leading-tight font-bold tracking-tight">
            Piutang rapi,
            <br />
            usaha lebih tenang.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-teal-100">
            Catat kasbon pelanggan, terima pembayaran sebagian, dan buat invoice profesional
            tanpa buku catatan yang mudah hilang.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-teal-50">
            {[
              "Status lunas dan sisa utang terhitung otomatis",
              "Riwayat pembayaran tersimpan dan dapat diaudit",
              "Invoice A4 siap cetak dan unduh PDF",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <IconCheck className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-teal-200">
          Dibuat untuk warung, toko, dan usaha kecil Indonesia.
        </p>
      </section>

      <section className="flex min-h-dvh flex-col bg-[#f6f7f4]">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-emerald-500 text-xs font-black text-white">
              K
            </span>
            <span className="text-sm font-bold tracking-tight">KasbonKu</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </section>
    </div>
  );
}
