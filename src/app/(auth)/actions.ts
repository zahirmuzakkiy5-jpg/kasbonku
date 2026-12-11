"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validation";

export interface AuthState {
  error?: string;
  success?: string;
}

function mapAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email atau password salah.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk Anda.";
  }
  if (normalized.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk.";
  }
  if (normalized.includes("password should be at least")) {
    return "Password terlalu lemah. Gunakan minimal 8 karakter.";
  }
  if (normalized.includes("rate limit")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  }
  return "Terjadi kesalahan. Silakan coba lagi.";
}

function safeRedirect(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!getSupabaseConfig()) {
    return { error: "Supabase belum dikonfigurasi. Hubungi administrator." };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: Object.values(fieldErrors(parsed.error)).flat()[0] ?? "Data tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: mapAuthError(error.message) };
  }

  redirect(safeRedirect(formData.get("redirect")));
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!getSupabaseConfig()) {
    return { error: "Supabase belum dikonfigurasi. Hubungi administrator." };
  }

  const parsed = registerSchema.safeParse({
    businessName: formData.get("businessName"),
    ownerName: formData.get("ownerName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: Object.values(fieldErrors(parsed.error)).flat()[0] ?? "Data tidak valid." };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        business_name: parsed.data.businessName,
        owner_name: parsed.data.ownerName ?? null,
      },
    },
  });

  if (error) {
    return { error: mapAuthError(error.message) };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    success:
      "Pendaftaran berhasil. Cek email Anda untuk mengonfirmasi akun, lalu masuk kembali.",
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
