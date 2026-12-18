import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Service role istemcisi: RLS'i atlar. YALNIZCA sunucuda, kredi düşme gibi işlerde kullanılır.
 * Anahtar asla tarayıcıya gönderilmez (NEXT_PUBLIC_ öneki yok).
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const url = supabaseUrl();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
