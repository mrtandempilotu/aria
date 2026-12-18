"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "@/app/giris/actions";

const inputClass =
  "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-[15px] outline-none transition focus:border-black/30 focus:ring-4 focus:ring-black/5";

export function AuthForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(signIn, {});
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(signUp, {});
  const isLogin = mode === "giris";
  const state = isLogin ? loginState : signupState;
  const pending = isLogin ? loginPending : signupPending;

  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 grid grid-cols-2 rounded-xl bg-black/5 p-1 text-sm font-medium">
        {(["giris", "kayit"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 transition ${mode === m ? "bg-white shadow-sm" : "text-black/55 hover:text-black"}`}
          >
            {m === "giris" ? "Giriş yap" : "Hesap oluştur"}
          </button>
        ))}
      </div>

      <form action={isLogin ? loginAction : signupAction} className="space-y-3" key={mode}>
        <input type="hidden" name="next" value={next} />
        {!isLogin && <input name="full_name" placeholder="Adınız (isteğe bağlı)" autoComplete="name" className={inputClass} />}
        <input name="email" type="email" required placeholder="E-posta" autoComplete="email" className={inputClass} />
        <input
          name="password"
          type="password"
          required
          minLength={isLogin ? undefined : 8}
          placeholder={isLogin ? "Şifre" : "Şifre (en az 8 karakter)"}
          autoComplete={isLogin ? "current-password" : "new-password"}
          className={inputClass}
        />

        {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        {state.info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.info}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-black py-3 text-[15px] font-semibold text-white transition hover:bg-black/85 disabled:opacity-60"
        >
          {pending ? "Bekleyin…" : isLogin ? "Giriş yap" : "Ücretsiz hesap oluştur"}
        </button>
        {!isLogin && <p className="text-center text-xs text-black/45">Yeni hesaplara 30 hoş geldin kredisi tanımlanır.</p>}
      </form>
    </div>
  );
}
