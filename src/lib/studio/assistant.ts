/**
 * Stüdyonun sohbet metinleri ve API çağrıları.
 * Sohbetin kendisi henüz kurallı; ileride `/api/chat` (Claude) ile serbest sohbete dönecek.
 */
import { brand } from "@/config/site";
import { shrinkPhotos } from "./shrinkImage";

export const BRIEF_STORAGE_KEY = "aria:brief";

// Ana sayfadan /app sayfasına dosya (File) aktarımı (sessionStorage boyut sınırına takılmamak için bellekte).
let pendingUploads: File[] = [];

export const setPendingUploads = (files: File[]) => {
  pendingUploads = files;
};

export const hasPendingUploads = () => pendingUploads.length > 0;

export const takePendingUploads = () => {
  const files = pendingUploads;
  pendingUploads = [];
  return files;
};

export const nowTime = () =>
  new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

export const uid = () => Math.random().toString(36).slice(2, 10);

export const welcomeMessage = `Merhaba! Ben ${brand.name}, sosyal medya yöneticinizim. ✨\n\nİşletmenizi birkaç cümleyle anlatın ve 📎 ile bir fotoğraf ekleyin (salonunuz, ürününüz, ekibiniz). Fotoğraftan sizin için kısa bir Reels videosu ve paylaşım metni hazırlayayım.`;

export const askPhoto =
  "Harika, işletmenizi tanıdım! 🙌 Şimdi sol alttaki 📎 simgesiyle bir fotoğraf ekleyin; tercihen içinde insan ya da ürün olan, dikey çekilmiş bir fotoğraf. Sonra bana nasıl bir video istediğinizi yazın (ör. \"samimi ve enerjik olsun\").";

export const askBusiness =
  "Fotoğraf için teşekkürler! Videoyu doğru hazırlayabilmem için önce işletmenizi birkaç cümleyle anlatır mısınız? (Ne yapıyorsunuz, nerede, kimlere hitap ediyorsunuz?)";

export type VideoStart = {
  requestId: string;
  clipCount: number;
  model: string;
  usd: number;
  /** Bu video için düşülen kredi ve kalan bakiye (giriş sistemi kapalıyken 0 / null). */
  credits?: number;
  balance?: number | null;
  plan: { scene: string; hook: string; caption: string; hashtags: string[]; callToAction: string; voiceover?: string };
};

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Sunucu hatası (${res.status})`);
  return data;
}

export async function startVideo(photos: File[], business: string, request: string): Promise<VideoStart> {
  const form = new FormData();
  const ready = await shrinkPhotos(photos);
  ready.forEach((photo) => form.append("photos", photo));
  form.set("business", business);
  form.set("request", request);
  return readJson<VideoStart>(await fetch("/api/video", { method: "POST", body: form }));
}

export type VideoStatus = { status: string; videoUrl: string | null };

export async function videoStatus(requestId: string): Promise<VideoStatus> {
  return readJson<VideoStatus>(await fetch(`/api/video/${requestId}`, { cache: "no-store" }));
}

export const TERMINAL_STATUSES = ["completed", "failed", "nsfw", "canceled"];
