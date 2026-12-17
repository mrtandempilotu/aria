/**
 * Gerçek üretim para harcar. Giriş ve kredi sistemi gelene kadar yalnızca yerel geliştirmede açık;
 * yayındaki bir sitede herkesin bedava video üretmesini engeller.
 * Bilinçli olarak açmak için: ARIA_LIVE_GENERATION=1
 */
export function liveGenerationBlocked(): string | null {
  if (process.env.NODE_ENV !== "production" || process.env.ARIA_LIVE_GENERATION === "1") return null;
  return "Canlı üretim henüz açık değil (giriş ve kredi sistemi bekleniyor).";
}
