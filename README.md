# KasbonKu

Aplikasi pencatatan kasbon, piutang, pembayaran, dan invoice untuk UMKM. Dibangun dengan Next.js 16 (App Router) dan Supabase.

## Prasyarat

- Node.js 20.9 atau lebih baru
- Project Supabase (hosted atau lokal)

## Setup Lokal

1. Install dependensi:

   ```bash
   npm install
   ```

2. Salin environment example dan isi kredensial Supabase:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Di macOS/Linux gunakan `cp .env.example .env.local`.

   Variabel yang wajib diisi:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   `SUPABASE_SERVICE_ROLE_KEY` hanya diperlukan untuk seed/operasi server-side dan tidak boleh diekspos ke browser.

3. Jalankan migrasi database (lihat bagian di bawah).

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

5. Buka `http://localhost:3000`, daftar akun, lalu mulai mencatat kasbon.

## Urutan Migrasi SQL

Jalankan file migrasi di Supabase SQL Editor **sesuai urutan nama file (timestamp)**:

1. `supabase/migrations/202612100001_initial_schema.sql`

Saat ini hanya ada satu migrasi awal. Migrasi tersebut membuat:

- Ekstensi `pgcrypto` dan `pg_trgm`
- Enum status transaksi dan metode pembayaran
- Tabel `profiles`, `customers`, `transactions`, `transaction_items`, `invoices`, `invoice_items`, `payments`, `invoice_sequences`, dan `audit_logs`
- Trigger profil otomatis, nomor invoice, validasi pembayaran, serta sinkronisasi status
- RPC `create_transaction`, `record_payment`, `void_payment`, `dashboard_summary`, dan `search_transactions`
- Kebijakan Row Level Security (RLS) per pengguna

Jika nanti ditambahkan file migrasi baru, jalankan setelah migrasi sebelumnya secara berurutan.

## Pengaturan Supabase Auth

Di Supabase Dashboard → Authentication → URL Configuration:

- **Site URL**: `http://localhost:3000`
- **Redirect URL**: `http://localhost:3000/auth/callback`

Untuk produksi, ganti dengan domain aplikasi Anda.

## Perintah Berguna

```bash
npm run dev        # Server pengembangan
npm run build      # Build produksi + pemeriksaan TypeScript
npm run start      # Menjalankan hasil build
npm run typecheck  # Pemeriksaan TypeScript saja
npm run lint       # ESLint
```

## Struktur Singkat

```text
src/
  app/          Halaman App Router (dashboard, kasbon, invoice, pembayaran, auth)
  components/   Komponen UI dan form
  lib/          Akses data, validasi, aksi server, PDF, dan utilitas
supabase/
  migrations/   Skema database dan RPC
```
