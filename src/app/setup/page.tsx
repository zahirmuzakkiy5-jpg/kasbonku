export const metadata = { title: "Konfigurasi Supabase" };

export default function SetupPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-base font-black text-white">
          K
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-stone-900">
          KasbonKu belum terhubung
        </h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          Aplikasi membutuhkan kredensial Supabase sebelum dapat digunakan. Buat file{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">.env.local</code> di root
          project dengan isi berikut.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-stone-900 p-4 text-xs leading-6 text-stone-100">
          {`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000`}
        </pre>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-6 text-stone-600">
          <li>Buat project di Supabase Hosted.</li>
          <li>Jalankan migrasi di folder `supabase/migrations` melalui SQL Editor.</li>
          <li>Salin URL dan anon key dari Project Settings → API.</li>
          <li>Restart server pengembangan.</li>
        </ol>
      </div>
    </main>
  );
}
