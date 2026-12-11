"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/(auth)/actions";
import { IconAlert } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";

const initialState: AuthState = {};

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Masuk ke KasbonKu</h1>
        <p className="mt-1 text-sm text-stone-500">
          Kelola kasbon dan piutang usaha Anda dari satu tempat.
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

      <input type="hidden" name="redirect" value={redirectTo ?? "/dashboard"} />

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

      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Memproses…" : "Masuk"}
      </Button>

      <p className="pt-1 text-center text-sm text-stone-500">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-teal-700 underline-offset-2 hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}
