# Aria — Ürün Yol Haritası (SaaS)

Hedef: Clara benzeri, işletmelere satılan yapay zekâ destekli sosyal medya yöneticisi.
Durum (2026-12-17): Tanıtım sayfası hazır. Uygulama henüz yok.

## Varsayılan teknik kararlar (değiştirilebilir)
| Konu | Karar | Neden |
|---|---|---|
| Uygulama | Mevcut Next.js 16 projesi, `/app` rotası | Tanıtım sayfasıyla tek kod tabanı, tek deploy |
| Veritabanı / giriş / dosya | Supabase projesi `kuxqxtcxmivxeztqlxzk` | Auth + Postgres + Storage tek yerde |
| Sohbet asistanı | Claude API (Sonnet) | Türkçe brief anlama, soru sorma, metin/caption yazma |
| Görsel / video üretimi | fal.ai | Tek API'den görsel (Flux / Nano Banana), video (Kling/Veo), avatar; kullandıkça öde |
| Ödeme | iyzico (Faz 3) | TL, Türk kartları, abonelik; Stripe Türkiye şirketlerini kabul etmiyor |
| Hosting | Vercel | Next.js için doğal, hesap bağlı |

## Faz 1 — MVP: "Sohbet et, fotoğraf yükle, gönderi al"  (≈1–2 hafta)
- [ ] Supabase şeması: `profiles`, `businesses`, `uploads`, `posts`, `generations`, `credits` + RLS
- [ ] Giriş / kayıt (e-posta + Google)
- [ ] `/app` ekranı: solda sohbet, sağda Gönderiler galerisi (Clara düzeni)
- [ ] Ana sayfadaki brief kutusu → kayıt → sohbete aktarılsın
- [ ] Fotoğraf yükleme (Supabase Storage)
- [ ] Asistan işletmeyi tanır, 2–3 soru sorar, işletme profili kaydeder
- [ ] Yüklenen fotoğraflardan yazılı paylaşım görselleri + caption üretimi
- [ ] Kredi sistemi (üretim başına kredi düşer), ücretsiz deneme kredisi

## Faz 2 — Video ve takvim  (≈2 hafta)
- [ ] Reels videosu: fotoğraflardan müzikli/geçişli video
- [ ] Konuşan avatarlı video (sunucu + Türkçe seslendirme)
- [ ] Takvim sekmesi: gönderileri tarih/saate yerleştirme
- [ ] Ücretsiz kullanıcıda video sonu flu + "Abone Ol" duvarı

## Faz 3 — Para kazanma
- [ ] iyzico abonelik (planlar: tanıtım sayfasındaki `plans`)
- [ ] Yıllık / aylık faturalandırma, kredi yenileme
- [ ] Fatura / e-arşiv entegrasyonu

## Faz 4 — Otomatik paylaşım ve reklam
- [ ] Meta (Instagram + Facebook) bağlantısı ve otomatik yayın
      ⚠ Meta App Review gerekir (haftalar sürebilir) — erken başvurulmalı
- [ ] TikTok Content Posting API
- [ ] "Öne Çıkar": Meta reklamı + WhatsApp'a müşteri yönlendirme

## Gerekli hesaplar / anahtarlar (kullanıcı ekler, sohbete yapıştırılmaz)
`.env.local` dosyasına:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API)
- `SUPABASE_SERVICE_ROLE_KEY` (gizli, sadece sunucuda)
- `ANTHROPIC_API_KEY` (console.anthropic.com)
- `FAL_KEY` (fal.ai → Keys)

## Maliyet notu (tahmini, doğrulanmadı)
Görsel üretimi birkaç sent, avatarlı video üretimi dolarlar mertebesinde olabilir.
Kredi fiyatları bu maliyetlerin üstünde belirlenmeli. Gerçek fiyatlar fal.ai ve Anthropic
fiyat sayfalarından kontrol edilmeli.
