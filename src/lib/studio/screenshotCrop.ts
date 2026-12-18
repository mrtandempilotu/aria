/**
 * Telefon ekran görüntüsü algılama: galeri uygulamasının saat çubuğu, başlık, beyaz bantlar ve alt düğmeleri
 * fotoğrafın üstünde/altında (bazen yanlarında) düz, renksiz şeritler olarak durur. Bu şeritleri bulup
 * yalnızca asıl fotoğraf bölgesini döndürür. Saf fonksiyon (tarayıcı ve Node'da test edilebilir).
 *
 * Güvenlik: yalnızca telefon ekranı oranındaki (uzun kenar / kısa kenar ≥ 1.85) görüntülere uygulanır ve
 * kesilen şeritler renksiz (beyaz/gri/siyah) olmalıdır; mavi gökyüzü gibi düz ama renkli alanlar kesilmez.
 */

export type PixelImage = { data: ArrayLike<number>; width: number; height: number };
/** 0–1 arası oranlar (sol, üst, genişlik, yükseklik). */
export type Region = { x: number; y: number; w: number; h: number };

const SCREEN_RATIO = 1.85;
/** Bir şeridin "dolu fotoğraf" sayılması için arka plandan farklı piksel oranı. */
const BUSY = 0.35;
/** Arka plan rengine bu uzaklıktaki pikseller "arka plan" sayılır. */
const BG_DIST = 28;
/** Arka planın renksiz sayılması için kanal farkı sınırı. */
const NEUTRAL = 24;

type Line = { photo: boolean };

function lineStats(img: PixelImage, horizontal: boolean, index: number, from: number, to: number): Line {
  const { data, width } = img;
  const px = (k: number) => {
    const x = horizontal ? k : index;
    const y = horizontal ? index : k;
    const o = (y * width + x) * 4;
    return [data[o], data[o + 1], data[o + 2]] as const;
  };
  // En sık rengi (16'lık kovalara bölerek) arka plan say.
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let k = from; k < to; k++) {
    const [r, g, b] = px(k);
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(key);
    if (e) {
      e.n++;
      e.r += r;
      e.g += g;
      e.b += b;
    } else buckets.set(key, { n: 1, r, g, b });
  }
  let bg = { n: 0, r: 0, g: 0, b: 0 };
  for (const e of buckets.values()) if (e.n > bg.n) bg = e;
  const br = bg.r / bg.n;
  const bgG = bg.g / bg.n;
  const bb = bg.b / bg.n;
  let same = 0;
  for (let k = from; k < to; k++) {
    const [r, g, b] = px(k);
    if (Math.abs(r - br) + Math.abs(g - bgG) + Math.abs(b - bb) < BG_DIST) same++;
  }
  const busy = 1 - same / (to - from);
  const neutral = Math.max(br, bgG, bb) - Math.min(br, bgG, bb) < NEUTRAL;
  return { photo: busy >= BUSY || !neutral };
}

/** En uzun "fotoğraf" aralığı; aradaki kısa düz boşluklar (≤ gap) köprülenir. */
function longestRun(lines: Line[], gap: number): [number, number] | null {
  let best: [number, number] | null = null;
  let start = -1;
  let lastPhoto = -1;
  const close = () => {
    if (start >= 0 && (!best || lastPhoto - start > best[1] - best[0])) best = [start, lastPhoto];
  };
  lines.forEach((l, i) => {
    if (!l.photo) return;
    if (start < 0 || i - lastPhoto > gap + 1) {
      close();
      start = i;
    }
    lastPhoto = i;
  });
  close();
  return best;
}

export function findPhotoRegion(img: PixelImage): Region | null {
  const { width, height } = img;
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  if (short < 20 || long / short < SCREEN_RATIO) return null;

  // Satırlar (dikey ekran görüntüsünde üst/alt şeritler).
  const rows = Array.from({ length: height }, (_, y) => lineStats(img, true, y, 0, width));
  const rowRun = longestRun(rows, Math.round(height * 0.02));
  if (!rowRun) return null;
  const [top, bottom] = rowRun;

  // Sütunlar, yalnızca bulunan satır aralığında (portre fotoğraflarda yan boşluklar).
  const cols = Array.from({ length: width }, (_, x) => lineStats(img, false, x, top, bottom + 1));
  const colRun = longestRun(cols, Math.round(width * 0.02)) ?? [0, width - 1];
  const [left, right] = colRun;

  const region: Region = {
    x: left / width,
    y: top / height,
    w: (right - left + 1) / width,
    h: (bottom - top + 1) / height,
  };
  // Neredeyse tamamı fotoğrafsa dokunma; çok küçük bir parça kaldıysa yanlış algılama say.
  if (region.w * region.h > 0.93 || region.w * region.h < 0.2) return null;
  // Kenarda kalan ince çizgileri temizlemek için hafif içeri al.
  const insetX = region.w * 0.01;
  const insetY = region.h * 0.01;
  return { x: region.x + insetX, y: region.y + insetY, w: region.w - 2 * insetX, h: region.h - 2 * insetY };
}
