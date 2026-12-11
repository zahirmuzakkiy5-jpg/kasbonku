"use client";

import { useEffect } from "react";
import { IconAlert } from "@/components/icons";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
        <IconAlert className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-lg font-bold text-stone-900">Terjadi kesalahan</h1>
      <p className="mt-1 max-w-md text-sm text-stone-500">
        Halaman tidak dapat dimuat. Coba muat ulang. Jika masalah berlanjut, periksa koneksi
        database dan konfigurasi environment.
      </p>
      <Button className="mt-5" onClick={reset}>
        Coba lagi
      </Button>
    </div>
  );
}
