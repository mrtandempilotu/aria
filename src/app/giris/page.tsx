import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { brand } from "@/config/site";
import { authConfigured } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `Giriş | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; hata?: string }> }) {
  const { next: rawNext, hata } = await searchParams;
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/app";
  const configured = authConfigured();
  if (configured && (await currentUser())) redirect(next);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#f6f5f2] px-5 py-12">
      <Link href="/" className="mb-8 text-2xl font-bold tracking-tight">{brand.name}</Link>
      <div className="w-full max-w-md rounded-3xl bg-white px-6 py-8 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)] sm:px-10">
        <h1 className="mb-1 text-center text-xl font-semibold">Stüdyoya hoş geldiniz</h1>
        <p className="mb-6 text-center text-sm text-black/55">{brand.tagline}</p>
        {hata && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Bağlantı geçersiz veya süresi dolmuş. Tekrar deneyin.</p>}
        {configured ? (
          <div className="flex justify-center"><AuthForm next={next} /></div>
        ) : (
          <p className="text-center text-sm text-black/60">Giriş sistemi henüz yapılandırılmadı.</p>
        )}
      </div>
    </main>
  );
}
