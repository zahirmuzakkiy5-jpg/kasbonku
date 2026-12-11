"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthState } from "@/app/(auth)/actions";
import { IconAlert, IconCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";

const initialState: AuthState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  if (state.success) {
    return (
      <div className="space-y-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <IconCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Pendaftaran berhasil
          </h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">{state.success}</p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Buat akun usaha</h1>
        <p className="mt-1 text-sm text-stone-500">
          Gratis, dan data usaha Anda terisolasi dengan aman.
        </p>
      </div>

      {state.error ? (
        <div
          role="alert"
          className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </div>
      ) : null}

      <div>
        <Label htmlFor="businessName">Nama usaha</Label>
        <Input
          id="businessName"
          name="businessName"
          autoComplete="organization"
          required
          placeholder="Warung Bu Sari"
        />
      </div>

      <div>
        <Label htmlFor="ownerName">Nama pemilik (opsional)</Label>
        <Input id="ownerName" name="ownerName" autoComplete="name" placeholder="Sari" />
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="nama@usaha.id"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Min. 8 karakter"
          />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Ulangi password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Ulangi password"
          />
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Mendaftarkan…" : "Daftar"}
      </Button>

      <p className="pt-1 text-center text-sm text-stone-500">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-teal-700 underline-offset-2 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
