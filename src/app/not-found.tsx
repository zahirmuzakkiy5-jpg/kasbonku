import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-bold tracking-[0.2em] text-teal-700 uppercase">404</p>
      <h1 className="mt-2 text-2xl font-bold text-stone-900">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-stone-500">
        Data atau halaman yang Anda cari mungkin sudah dipindahkan atau tidak tersedia.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
      >
        Kembali ke dashboard
      </Link>
    </main>
  );
}
