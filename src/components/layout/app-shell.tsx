import Link from "next/link";
import type { ReactNode } from "react";
import { IconLogout, IconPlus } from "@/components/icons";
import { BottomNav, SidebarNav } from "@/components/layout/nav";
import { ButtonLink } from "@/components/ui/button";
import { initials } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { signOutAction } from "@/app/(auth)/actions";

export function AppShell({ profile, children }: { profile: Profile; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-teal-800 focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-stone-100 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-sm font-black text-white shadow-sm">
            K
          </span>
          <div>
            <p className="text-sm font-bold tracking-tight text-stone-900">KasbonKu</p>
            <p className="text-[10px] font-medium tracking-wide text-stone-400 uppercase">
              Catatan Piutang
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.14em] text-stone-400 uppercase">
            Menu
          </p>
          <SidebarNav />
          <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50/60 p-3">
            <p className="text-xs font-semibold text-teal-900">Catat kasbon baru</p>
            <p className="mt-0.5 text-[11px] leading-4 text-teal-700">
              Buat tagihan dan invoice dalam satu langkah.
            </p>
            <ButtonLink href="/transactions/new" size="sm" className="mt-2.5 w-full">
              <IconPlus className="h-3.5 w-3.5" />
              Kasbon baru
            </ButtonLink>
          </div>
        </div>

        <div className="border-t border-stone-100 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-bold text-stone-600">
              {initials(profile.business_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-stone-800">
                {profile.business_name}
              </p>
              <Link
                href="/settings"
                className="text-[11px] text-stone-500 hover:text-teal-700 hover:underline"
              >
                Pengaturan usaha
              </Link>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600"
                aria-label="Keluar dari akun"
                title="Keluar"
              >
                <IconLogout className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-emerald-500 text-xs font-black text-white">
            K
          </span>
          <span className="text-sm font-bold tracking-tight text-stone-900">KasbonKu</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="max-w-36 truncate text-xs font-medium text-stone-500">
            {profile.business_name}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-[10px] font-bold text-stone-600">
            {initials(profile.business_name)}
          </span>
        </div>
      </header>

      <main id="konten-utama" className="pb-24 lg:pl-64 lg:pb-8">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
