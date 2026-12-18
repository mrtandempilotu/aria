// Claude ile "fotoğraf + işletme bilgisi → video istemi + paylaşım metni".
// Yalnızca sunucu tarafında kullanın. Hem API rotaları hem `node scripts/*.mjs` içe aktarabilsin diye
// yol takma adı (@/...) kullanmaz.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

/**
 * Next.js mevcut process.env değerlerini .env.local ile ezmez.
 * Windows kullanıcı ortamında eski bir ANTHROPIC_API_KEY / ANTHROPIC_BASE_URL tanımlıysa
 * geliştirmede .env.local değerleri öncelikli olsun.
 */
function createAnthropicClient(): Anthropic {
  if (process.env.NODE_ENV !== "production") {
    for (const candidate of [path.join(process.cwd(), ".env.local"), path.join(process.cwd(), "site", ".env.local")]) {
      if (existsSync(candidate)) {
        const local = parseEnv(readFileSync(candidate, "utf8"));
        if (local.ANTHROPIC_API_KEY) {
          return new Anthropic({
            apiKey: local.ANTHROPIC_API_KEY,
            baseURL: local.ANTHROPIC_BASE_URL || "https://api.anthropic.com",
          });
        }
      }
    }
  }
  return new Anthropic();
}

export const PLANNER_MODEL = "claude-opus-5-5";

/** Müşteriye gösterilen her şeyin dili. Türkiye ile başlıyoruz; yeni pazar = buraya bir satır. */
export const CONTENT_LANGUAGES = {
  tr: { name: "Türkçe", market: "Türkiye" },
  en: { name: "English", market: "global" },
  de: { name: "Deutsch", market: "Almanya" },
} as const;

export type ContentLanguage = keyof typeof CONTENT_LANGUAGES;

export const DEFAULT_LANGUAGE: ContentLanguage = "tr";

/** Arka plan müziği türleri. Her tür için kütüphanede (assets/music/<tür>/) parçalar bulunur. */
export const MUSIC_MOODS = ["enerjik", "sicak", "luks", "sakin", "eglenceli"] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

export const VideoPlanSchema = z.object({
  photo_summary: z
    .string()
    .describe("İçerik dilinde: fotoğrafta ne görüldüğünün kısa özeti (kişi, ürün, mekân, ışık)."),
  scene: z
    .string()
    .describe(
      "İçerik dilinde: videoda ne olacağının müşteriye gösterilen tarifi. Müşteri bunu okuyup düzeltme isteyebilir.",
    ),
  model_prompt: z
    .string()
    .describe(
      "Tek fotoğraf varsa ana teknik istem, çoklu fotoğrafta tüm kliplerin genel özeti; her zaman İngilizce, en fazla 600 karakter. Müşteriye gösterilmez.",
    ),
  clip_prompts: z
    .array(z.string())
    .describe(
      "Verilen her fotoğraf için aynı sırada birer teknik istem (toplam fotoğraf sayısı kadar eleman). Her biri yalnızca o fotoğrafta görüleni canlandırır, her zaman İngilizce ve en fazla 500 karakterdir.",
    ),
  hook: z.string().describe("İçerik dilinde: ilk 2 saniyede dikkat çeken hareket."),
  caption: z.string().describe("İçerik dilinde: Instagram/TikTok paylaşım metni, 2-4 kısa cümle."),
  hashtags: z
    .array(z.string())
    .describe("8-12 hashtag, # ile; içerik dilinde ve hedef pazarda gerçekten aranan, yerel olanlar."),
  call_to_action: z.string().describe("İçerik dilinde: kısa harekete çağrı."),
  voiceover: z
    .string()
    .describe(
      "İçerik dilinde: videonun arkasında okunacak reklam seslendirmesi (dış ses). Her 5 sn klip için en fazla 10 kelime; düz metin, emoji/hashtag yok.",
    ),
  title_text: z
    .string()
    .describe(
      "İçerik dilinde: videonun başında büyük yazılacak kısa başlık — genelde işletmenin adı ya da 2-5 kelimelik çarpıcı bir slogan. En fazla 32 karakter, emoji yok.",
    ),
  end_text: z
    .string()
    .describe(
      "İçerik dilinde: son 3 saniyede ekranda kalacak kapanış yazısı, en fazla 2 kısa satır (satırları \\n ile ayır). Harekete çağrı + yalnızca anlatımda verilen iletişim bilgisi (telefon, adres, saat); verilmemişse uydurma.",
    ),
  music_mood: z
    .enum(MUSIC_MOODS)
    .describe(
      "Arka plan müziği türü: enerjik (macera, spor, eğlence mekânı), sicak (kafe, restoran, fırın), luks (otel, kuaför, butik), sakin (spa, yoga, sağlık), eglenceli (çocuk, oyun, parti).",
    ),
});

export type VideoPlan = z.infer<typeof VideoPlanSchema>;

export type PhotoInput = { base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export type PlanInput = {
  /** Müşteriye gösterilecek içeriğin dili. Varsayılan Türkçe. */
  language?: ContentLanguage;
  /** İşletmenin kendi anlatımı, örn. "Fethiye'de bilardo akademisi, ders ve turnuva". */
  business: string;
  /** Müşterinin ek isteği, örn. "daha enerjik olsun". Boş olabilir. */
  request?: string;
  /** Tek fotoğraf (eski uyumluluk). */
  photo?: PhotoInput;
  /** Bir veya birden fazla fotoğraf (sırayla tek Reels montajı yapılır). */
  photos?: PhotoInput[];
};

// Sabit kalır → istem önbelleğinden yararlanır. Değişken bilgiler kullanıcı mesajına gider.
const SYSTEM = `Sen Aria'nın sosyal medya video yönetmenisin. Küçük işletmeler için Reels/TikTok videoları planlıyorsun.

Sana 1 veya daha fazla işletme fotoğrafı ve işletmenin anlatımı gelir. Her fotoğraf kendi klibinin İLK KARESİ olacak; görselden video modeli onu canlandıracak. Birden fazla fotoğraf varsa klipler sırayla tek bir Reels videosunda birleştirilecek.

Müşterinin gördüğü her alan (photo_summary, scene, hook, caption, hashtags, call_to_action) kullanıcı mesajında belirtilen İÇERİK DİLİNDE ve o pazarın kültürüne uygun olur.
model_prompt ve clip_prompts ise yalnızca video modeline gider: her zaman İngilizce yaz (modeller en iyi İngilizceyi anlıyor).
clip_prompts dizisi verilen fotoğraf sayısıyla BİREBİR aynı sayıda ve aynı sırada olmalı; her eleman yalnızca kendi fotoğrafındaki sahneyi anlatmalı.

Sahne (scene, model_prompt, clip_prompts) kuralları:
- Her fotoğraf için yaklaşık 5 saniyelik, birbiriyle uyumlu akıcı birer sahne anlat (çıktı dikey 9:16 Reels/TikTok biçiminde hazırlanacak; ana konu kadrajın ortasında kalsın).
- Her klipte yalnızca O fotoğrafta gerçekten olanı canlandır. Fotoğrafta olmayan kişi, ürün, logo veya yazı ekleme.
- Kişinin yüzünü, kıyafetini ve ürünü olduğu gibi koru; ürün net ve görünür kalsın.
- İlk 2 saniyede belirgin bir hareketle başla (ürünle etkileşim, kameranın yaklaşması, mekânda canlılık).
- Kamera hareketini somut söyle (slow push-in, orbit, handheld follow gibi) ve doğal, inandırıcı fizik iste.
- Video modelinden ekranda yazı, altyazı veya filigran isteme (yazıları biz sonradan ekliyoruz: title_text başta, konuşma altyazısı ortada, end_text sonda).
- Videoda kimse kameraya konuşmasın; ağız/dudak hareketiyle konuşma gösterme (ses arkadan dış ses olarak eklenecek). Bunu her klip isteminde "no one speaks to camera, no talking, mouths closed or natural" gibi açıkça belirt.
- Gerçekçi ve sıcak bir ticari reklam havası ver; abartılı efekt kullanma.

Seslendirme (voiceover) bir reklam spikerinin dış sesidir: sıcak, akıcı, kısa cümleler; işletmenin adını ve en güçlü özelliğini söylesin, harekete çağrıyla bitsin. Uzunluğu video süresine sığmalı (5 sn başına en fazla 10 kelime). Sayıları ve saatleri okunduğu gibi yaz (örn. "sabah ondan gece yarısına kadar").

Paylaşım metni işletmenin yerine ve müşterisine hitap etsin, samimi ve kısa yazılsın; çeviri gibi değil, o dilde doğal yazılmış gibi olsun.
İşletmenin anlatımında olmayan kampanya, indirim, ikram, fiyat, ödül veya iddia uydurma; yalnızca verilen bilgileri kullan.
Fotoğraflardan biri uygunsuzsa ya da işletmeyle ilgisizse bunu photo_summary'de açıkça belirt.`;

export async function planVideo(input: PlanInput, client = createAnthropicClient()): Promise<VideoPlan> {
  const photos = input.photos ?? (input.photo ? [input.photo] : []);
  if (photos.length === 0) throw new Error("En az bir fotoğraf gerekli.");

  const lang = CONTENT_LANGUAGES[input.language ?? DEFAULT_LANGUAGE];
  const imageBlocks = photos.flatMap((p, index) => [
    ...(photos.length > 1 ? [{ type: "text" as const, text: `Fotoğraf ${index + 1}:` }] : []),
    {
      type: "image" as const,
      source: { type: "base64" as const, media_type: p.mediaType, data: p.base64 },
    },
  ]);

  const response = await client.beta.messages.parse({
    model: PLANNER_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: zodOutputFormat(VideoPlanSchema) },
    cache_control: { type: "ephemeral" },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          ...imageBlocks,
          {
            type: "text",
            text: [
              `İçerik dili: ${lang.name} (pazar: ${lang.market})`,
              `Fotoğraf sayısı: ${photos.length} (${photos.length > 1 ? "her biri 5 sn klip, sonra dikey 9:16 tek video olarak birleştirilecek" : "5 sn dikey 9:16 klip"})`,
              `İşletme: ${input.business}`,
              input.request ? `Müşterinin isteği: ${input.request}` : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Claude bu isteği reddetti (${response.stop_details?.category ?? "bilinmiyor"}).`);
  }
  if (!response.parsed_output) {
    throw new Error(`Video planı okunamadı (stop_reason: ${response.stop_reason}).`);
  }

  const parsed = response.parsed_output;
  const clipPrompts = photos.map((_, i) => parsed.clip_prompts[i]?.trim() || parsed.model_prompt);
  return { ...parsed, clip_prompts: clipPrompts };
}
