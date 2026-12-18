/**
 * Tarayıcıda fotoğrafı küçültür (JPEG). Sunucu tek istekte en fazla ~4,5 MB kabul eder (Vercel);
 * telefon fotoğrafları 3-8 MB olduğu için yüklemeden önce yeniden boyutlandırılır.
 * Video modeli için 1600 px uzun kenar fazlasıyla yeterli.
 * Telefon ekran görüntüsü yüklenmişse saat çubuğu, beyaz bantlar ve galeri düğmeleri kırpılır (screenshotCrop).
 */
import { findPhotoRegion, type Region } from "./screenshotCrop";
const REQUEST_BUDGET_BYTES = 4 * 1024 * 1024;

/** Küçük bir kopyada fotoğraf bölgesini bulur (ekran görüntüsü değilse null). */
function detectPhotoRegion(bitmap: ImageBitmap): Region | null {
  try {
    const aw = 180;
    const ah = Math.max(1, Math.round((bitmap.height / bitmap.width) * aw));
    const probe = document.createElement("canvas");
    probe.width = aw;
    probe.height = ah;
    const pctx = probe.getContext("2d", { willReadFrequently: true });
    if (!pctx) return null;
    pctx.drawImage(bitmap, 0, 0, aw, ah);
    return findPhotoRegion(pctx.getImageData(0, 0, aw, ah));
  } catch {
    return null;
  }
}

async function encode(file: File, maxSide: number, quality: number): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const region = detectPhotoRegion(bitmap);
    const sx = region ? Math.round(region.x * bitmap.width) : 0;
    const sy = region ? Math.round(region.y * bitmap.height) : 0;
    const sw = region ? Math.round(region.w * bitmap.width) : bitmap.width;
    const sh = region ? Math.round(region.h * bitmap.height) : bitmap.height;
    const scale = Math.min(1, maxSide / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}

/** Tüm fotoğrafları toplamı istek sınırına sığacak şekilde küçültür; küçültülemeyen dosya olduğu gibi kalır. */
export async function shrinkPhotos(files: File[]): Promise<File[]> {
  const steps: Array<[number, number]> = [
    [1600, 0.85],
    [1280, 0.78],
    [1024, 0.7],
  ];
  let result = files;
  for (const [side, quality] of steps) {
    try {
      result = await Promise.all(files.map((f) => encode(f, side, quality)));
    } catch {
      return files;
    }
    const total = result.reduce((sum, f) => sum + f.size, 0);
    if (total <= REQUEST_BUDGET_BYTES) return result;
  }
  return result;
}
