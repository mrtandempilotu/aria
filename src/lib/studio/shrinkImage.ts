/**
 * Tarayıcıda fotoğrafı küçültür (JPEG). Sunucu tek istekte en fazla ~4,5 MB kabul eder (Vercel);
 * telefon fotoğrafları 3-8 MB olduğu için yüklemeden önce yeniden boyutlandırılır.
 * Video modeli için 1600 px uzun kenar fazlasıyla yeterli.
 */
const REQUEST_BUDGET_BYTES = 4 * 1024 * 1024;

async function encode(file: File, maxSide: number, quality: number): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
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
