import "server-only";
import { NextResponse } from "next/server";
import { authConfigured } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";
import { liveGenerationBlocked } from "./liveGuard";

export type GenerationAccess =
  | { ok: true; userId: string | null }
  | { ok: false; response: NextResponse };

/**
 * Üretim API'lerine kim girebilir:
 * - Yayında: canlı kilit açık olmalı (ARIA_LIVE_GENERATION=1) VE kullanıcı giriş yapmış olmalı.
 * - Yerelde: giriş sistemi yapılandırıldıysa giriş şart; yapılandırılmadıysa eskisi gibi serbest (userId=null).
 */
export async function generationAccess(): Promise<GenerationAccess> {
  const blocked = liveGenerationBlocked();
  if (blocked) return { ok: false, response: NextResponse.json({ error: blocked }, { status: 403 }) };

  if (!authConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, response: NextResponse.json({ error: "Giriş sistemi yapılandırılmadı." }, { status: 503 }) };
    }
    return { ok: true, userId: null };
  }

  const user = await currentUser();
  if (!user) return { ok: false, response: NextResponse.json({ error: "Devam etmek için giriş yapın." }, { status: 401 }) };
  return { ok: true, userId: user.id };
}
