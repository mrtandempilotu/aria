import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Video başına kredi: fotoğraf (5 sn'lik klip) başına.
 * Maliyet (yaklaşık): Higgsfield ~$0.16 + ses/plan ~$0.05 / klip. Fiyatlar değişirse burayı güncelle.
 */
export const VIDEO_CREDITS_PER_CLIP = 10;

export class InsufficientCreditsError extends Error {
  constructor() {
    super("insufficient_credits");
  }
}

/** Kullanıcının kendi bakiyesi (RLS ile kendi satırını okur). */
export async function getBalance(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("credit_balances").select("balance").maybeSingle();
  return data?.balance ?? 0;
}

function admin() {
  const client = createAdminClient();
  if (!client) throw new Error("SUPABASE_SERVICE_ROLE_KEY eksik: kredi düşülemiyor.");
  return client;
}

/** Krediyi atomik düşer; yetmezse InsufficientCreditsError. Kalan bakiyeyi döner. */
export async function spendCredits(ownerId: string, amount: number, reason: string): Promise<number> {
  const { data, error } = await admin().rpc("spend_credits", { p_owner: ownerId, p_amount: amount, p_reason: reason });
  if (error) {
    if (error.message.includes("insufficient_credits")) throw new InsufficientCreditsError();
    throw new Error(`Kredi düşülemedi: ${error.message}`);
  }
  return data as number;
}

/** Başarısız üretimde iade. Hata fırlatmaz, sadece kaydeder (asıl hatayı gölgelemesin). */
export async function refundCredits(ownerId: string, amount: number, reason = "refund"): Promise<void> {
  if (amount <= 0) return;
  const { error } = await admin().rpc("refund_credits", { p_owner: ownerId, p_amount: amount, p_reason: reason });
  if (error) console.error("[credits] iade başarısız", ownerId, amount, error.message);
}
