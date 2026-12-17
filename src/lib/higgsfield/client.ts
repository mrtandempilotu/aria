// Higgsfield API istemcisi — yalnızca sunucu tarafında kullanın (anahtar tarayıcıya gitmemeli).
// Dokümantasyon: https://docs.higgsfield.ai/docs
// Bilerek bağımlılıksız yazıldı: hem Next.js API rotaları hem de `node scripts/*.mjs` kullanabilsin.

export const HIGGSFIELD_BASE_URL = "https://api.higgsfield.ai";

/** Görselden video modelleri. Her modelin alan adları farklı olduğu için gövdeyi kendisi kurar. */
export type VideoBrief = { image_url: string; prompt: string; duration: 5 | 10 };

export const VIDEO_MODELS = {
  // En ucuz (blog başlangıç fiyatı ≈ $0.042/sn). Ses yok, çözünürlük sabit.
  kling25: {
    id: "kling-video/v2.5-turbo/standard/image-to-video",
    label: "Kling 2.5 Turbo Standard",
    build: (b: VideoBrief) => ({ image_url: b.image_url, prompt: b.prompt, duration: b.duration }),
  },
  // Sesli, dikey 9:16 (≈ $0.07/sn).
  kling26: {
    id: "kling-video/v2.6/pro/image-to-video",
    label: "Kling 2.6 Pro (sesli)",
    build: (b: VideoBrief) => ({ ...b, sound: "on", aspect_ratio: "9:16" }),
  },
  // Fiyatı yayınlanmamış; teklifle karşılaştırmak için.
  grok15: {
    id: "xai/grok-imagine-video/v1.5/reference-to-video",
    label: "Grok Imagine Video 1.5 (480p)",
    build: (b: VideoBrief) => ({ ...b, resolution: "480p", aspect_ratio: "9:16" }),
  },
  // Kaliteli ve sesli (≈ $0.0738/sn).
  seedance25: {
    id: "bytedance/seedance-2.5/image-to-video",
    label: "Seedance 2.5 (720p, sesli)",
    build: (b: VideoBrief) => ({ ...b, resolution: "720p", generate_audio: true }),
  },
} as const;

export type VideoModelKey = keyof typeof VIDEO_MODELS;

/** Varsayılan modeller. Değiştirmek için yalnızca burayı güncelleyin. */
export const HIGGSFIELD_MODELS: { video: VideoModelKey; image: string } = {
  video: "kling25",
  image: "higgsfield-ai/soul/v2/standard",
};

export type RequestStatus =
  | "queued"
  | "in_progress"
  | "completed"
  | "failed"
  | "nsfw"
  | "canceled";

export type SubmitResponse = {
  status: RequestStatus;
  request_id: string;
  status_url: string;
  cancel_url: string;
};

export type StatusResponse = {
  status: RequestStatus;
  request_id: string;
  error?: string;
  video?: { url: string };
  images?: { url: string }[];
};

const TERMINAL: RequestStatus[] = ["completed", "failed", "nsfw", "canceled"];

function credentials(): string {
  const value = process.env.HIGGSFIELD_API_KEY;
  if (!value || !value.includes(":")) {
    throw new Error(
      "HIGGSFIELD_API_KEY eksik. .env.local içine 'KEY_ID:KEY_SECRET' biçiminde ekleyin.",
    );
  }
  return value;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path.startsWith("http") ? path : `${HIGGSFIELD_BASE_URL}/${path}`, {
    ...init,
    headers: {
      Authorization: `Key ${credentials()}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Higgsfield ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

type EstimateResponse =
  | { type: "estimate"; usd: string; credits?: string }
  | { type: "description"; pricing_description: string };

/**
 * Üretmeden önce dolar cinsinden fiyat teklifi alır.
 * Bazı modeller tutar yerine "720p: $0.0315" gibi saniye başı fiyat metni döner;
 * o zaman isteğin çözünürlüğüne göre fiyat × süre hesaplanır.
 */
export async function estimateUsd(
  model: string,
  body: { duration?: number; resolution?: string },
): Promise<number> {
  const data = await call<EstimateResponse>(`estimate/${model}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (data.type === "estimate") return Number(data.usd);

  // "720p: $0.0315" veya "audio on (sound=on): $0.1332" gibi parçalar.
  const rates = [
    ...data.pricing_description.matchAll(/([^;:.]+?):\s*\$(\d+(?:\.\d+)?)/g),
  ].map(([, label, usd]) => ({ label: label.trim().toLowerCase(), usd: Number(usd) }));
  // İstekteki değerlerden (çözünürlük, sound=on…) etikete uyanı seç; yoksa ilk fiyat.
  const wanted = Object.entries(body)
    .filter(([, v]) => typeof v === "string" && v.length < 12)
    .flatMap(([k, v]) => [String(v).toLowerCase(), `${k}=${String(v).toLowerCase()}`]);
  const rate =
    rates.find((r) => wanted.some((w) => r.label.endsWith(w) || r.label.includes(`(${w})`))) ??
    rates[0];
  if (!rate || !body.duration) {
    throw new Error(`Fiyat okunamadı: ${data.pricing_description}`);
  }
  return rate.usd * body.duration;
}

/** Bir dosyayı Higgsfield'in geçici depolamasına yükler ve herkese açık URL döndürür. */
export async function uploadFile(bytes: Uint8Array, contentType: string): Promise<string> {
  const target = await call<{
    public_url: string;
    upload_url: string;
    upload_headers: Record<string, string>;
  }>("files/generate-upload-url", {
    method: "POST",
    body: JSON.stringify({ content_type: contentType }),
  });
  // Ön imzalı adrese API anahtarı GÖNDERİLMEZ.
  const put = await fetch(target.upload_url, {
    method: "PUT",
    headers: target.upload_headers,
    body: new Blob([new Uint8Array(bytes)], { type: contentType }),
  });
  if (!put.ok) throw new Error(`Yükleme başarısız: ${put.status}`);
  return target.public_url;
}

export async function submit(model: string, body: object, idempotencyKey?: string) {
  return call<SubmitResponse>(model, {
    method: "POST",
    body: JSON.stringify(body),
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
  });
}

export async function getStatus(requestId: string) {
  return call<StatusResponse>(`requests/${requestId}/status`);
}

/** İş bitene kadar bekler (webhook kurulana kadar yedek yöntem). */
export async function waitFor(
  requestId: string,
  { intervalMs = 5000, timeoutMs = 10 * 60 * 1000, onTick }: {
    intervalMs?: number;
    timeoutMs?: number;
    onTick?: (s: RequestStatus) => void;
  } = {},
): Promise<StatusResponse> {
  const started = Date.now();
  for (;;) {
    const s = await getStatus(requestId);
    onTick?.(s.status);
    if (TERMINAL.includes(s.status)) return s;
    if (Date.now() - started > timeoutMs) throw new Error("Zaman aşımı: iş hâlâ sürüyor.");
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
