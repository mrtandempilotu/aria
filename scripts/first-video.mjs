// İlk gerçek video testi: fotoğraf yükler → fiyat teklifi alır → video üretir → indirir → maliyeti yazar.
// Kullanım (site klasöründe; anahtarlar .env.local'dan okunur):
//   node scripts/first-video.mjs <foto.jpg> ["istem"]            → sadece fiyat (para harcamaz)
//   node scripts/first-video.mjs <foto.jpg> --compare            → tüm modellerin fiyatı
//   node scripts/first-video.mjs <foto.jpg> ["istem"] --yes      → üret
//   --model=kling25|kling26|grok15|seedance25   (varsayılan: en ucuz, kling25)
//   --business="Fethiye'de bilardo akademisi"   → Claude fotoğrafa bakıp istemi ve paylaşım metnini yazar
//   --request="daha enerjik olsun"              → müşterinin ek isteği (isteğe bağlı)
//   --lang=tr|en|de                              → içerik dili (varsayılan tr)
// Not: --business verildiğinde Claude çağrısı (birkaç sent) fiyat modunda da yapılır; Higgsfield'e para gitmez.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";

// .env.local, Windows'ta tanımlı eski değişkenlerin ÜSTÜNE yazılsın (node --env-file yazmaz).
if (existsSync(".env.local")) Object.assign(process.env, parseEnv(readFileSync(".env.local", "utf8")));
import {
  HIGGSFIELD_MODELS,
  VIDEO_MODELS,
  estimateUsd,
  submit,
  uploadFile,
  waitFor,
} from "../src/lib/higgsfield/client.ts";
import { planVideo } from "../src/lib/studio/videoPlan.ts";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [photo, prompt = "Sinematik, akıcı kamera hareketi; mekânı canlı ve davetkâr gösteren kısa sosyal medya videosu."] =
  args.filter((a) => !a.startsWith("--"));

if (!photo) {
  console.error('Kullanım: node scripts/first-video.mjs <foto.jpg> ["istem"] [--compare] [--model=...] [--yes]');
  process.exit(1);
}

const key = option("model") ?? HIGGSFIELD_MODELS.video;
if (!VIDEO_MODELS[key]) {
  console.error(`Bilinmeyen model: ${key}. Seçenekler: ${Object.keys(VIDEO_MODELS).join(", ")}`);
  process.exit(1);
}

const types = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const contentType = types[extname(photo).toLowerCase()];
if (!contentType) throw new Error("Desteklenen biçimler: jpg, png, webp");

const bytes = await readFile(photo);
const business = option("business");
let videoPrompt = prompt;

if (business) {
  console.log("0/4 Claude fotoğrafa bakıp video planı yazıyor…");
  const plan = await planVideo({
    business,
    language: option("lang") ?? "tr",
    request: option("request"),
    photo: { base64: bytes.toString("base64"), mediaType: contentType },
  });
  videoPrompt = plan.model_prompt;
  console.log(`    Fotoğraf: ${plan.photo_summary}`);
  console.log(`    Açılış:   ${plan.hook}`);
  console.log(`    Sahne:    ${plan.scene}`);
  console.log(`\n    Paylaşım metni:\n    ${plan.caption}\n    ${plan.call_to_action}\n    ${plan.hashtags.join(" ")}\n`);
}

console.log(`1/4 Fotoğraf yükleniyor: ${basename(photo)}`);
const brief = { image_url: await uploadFile(bytes, contentType), prompt: videoPrompt, duration: 10 };

console.log("2/4 Fiyat teklifi alınıyor (10 sn video)…");
const keys = flag("compare") ? Object.keys(VIDEO_MODELS) : [key];
const quotes = {};
for (const k of keys) {
  const m = VIDEO_MODELS[k];
  try {
    quotes[k] = await estimateUsd(m.id, m.build(brief));
    console.log(`    ${m.label.padEnd(32)} $${quotes[k].toFixed(4)}${k === key ? "  ← seçili" : ""}`);
  } catch (e) {
    console.log(`    ${m.label.padEnd(32)} teklif alınamadı (${String(e.message).slice(0, 80)})`);
  }
}

if (!flag("yes")) {
  console.log("\nPara harcanmadı. Üretmek için komutun sonuna --yes ekleyin.");
  process.exit(0);
}

const model = VIDEO_MODELS[key];
const usd = quotes[key] ?? (await estimateUsd(model.id, model.build(brief)));
console.log(`3/4 ${model.label} ile üretiliyor (birkaç dakika sürebilir)…`);
const job = await submit(model.id, model.build(brief), randomUUID());
const started = Date.now();
const result = await waitFor(job.request_id, {
  onTick: (s) => process.stdout.write(`    ${s} (${Math.round((Date.now() - started) / 1000)} sn)\r`),
});
console.log();

if (result.status !== "completed" || !result.video) {
  console.error(`Üretim tamamlanmadı: ${result.status} ${result.error ?? ""} (başarısız işler ücretlendirilmez)`);
  process.exit(1);
}

console.log("4/4 İndiriliyor…");
await mkdir("output", { recursive: true });
const file = join("output", `ilk-video-${key}-${job.request_id}.mp4`);
await writeFile(file, Buffer.from(await (await fetch(result.video.url)).arrayBuffer()));

console.log(`\nHazır: ${file}`);
console.log(`Model: ${model.label} · Maliyet: $${usd.toFixed(4)} · Süre: ${Math.round((Date.now() - started) / 1000)} sn`);
