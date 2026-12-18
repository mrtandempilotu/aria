/** Supabase ortam değişkenleri. Anahtar yoksa giriş sistemi kapalı sayılır (yerel geliştirme eskisi gibi çalışır). */
export function supabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
}

/** Tarayıcıya gidebilen açık anahtar (yeni "publishable" ya da eski "anon"). */
export function supabasePublicKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined;
}

export function authConfigured(): boolean {
  return Boolean(supabaseUrl() && supabasePublicKey());
}
