"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; info?: string };

/** Yalnızca site içi yollara dönülür (açık yönlendirme açığı olmasın). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

function readCredentials(form: FormData) {
  return {
    email: String(form.get("email") ?? "").trim().toLowerCase(),
    password: String(form.get("password") ?? ""),
  };
}

function translate(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-posta veya şifre hatalı.";
  if (m.includes("email not confirmed")) return "E-postanızı henüz onaylamadınız. Gelen kutunuzdaki bağlantıya tıklayın.";
  if (m.includes("already registered")) return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.";
  if (m.includes("password")) return "Şifre en az 8 karakter olmalı.";
  if (m.includes("rate limit")) return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.";
  return "Bir sorun oluştu. Lütfen tekrar deneyin.";
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!authConfigured()) return { error: "Giriş sistemi henüz yapılandırılmadı." };
  const { email, password } = readCredentials(form);
  if (!email || !password) return { error: "E-posta ve şifrenizi girin." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: translate(error.message) };
  redirect(safeNext(form.get("next")));
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!authConfigured()) return { error: "Giriş sistemi henüz yapılandırılmadı." };
  const { email, password } = readCredentials(form);
  const fullName = String(form.get("full_name") ?? "").trim().slice(0, 80);
  if (!email.includes("@")) return { error: "Geçerli bir e-posta girin." };
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName || null },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`,
    },
  });
  if (error) return { error: translate(error.message) };
  // E-posta onayı açıksa oturum hemen oluşmaz.
  if (!data.session) return { info: "Hesabınız oluşturuldu. E-postanıza gelen bağlantıya tıklayarak onaylayın." };
  redirect(safeNext(form.get("next")));
}
