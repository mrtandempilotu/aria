/**
 * Gerçek üretim para harcar. Yayında bilinçli olarak açılana kadar kapalı (giriş + kredi hazır;
 * canlı anahtarlar ve son kontroller bekleniyor). Açmak için Vercel'de: ARIA_LIVE_GENERATION=1
 */
export function liveGenerationBlocked(): string | null {
  if (process.env.NODE_ENV !== "production" || process.env.ARIA_LIVE_GENERATION === "1") return null;
  return "Video üretimi çok yakında açılıyor. Hesabınız ve kredileriniz hazır, takipte kalın!";
}
