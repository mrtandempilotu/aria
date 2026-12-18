// Videoya basılan yazılar: başta başlık, ortada kelime kelime konuşma altyazısı, sonda kapanış.
// ASS (libass) altyazı dosyası üretir; ffmpeg `ass` filtresiyle videoya basılır. Yalnızca sunucu tarafında.

import type { SpokenWord } from "@/lib/elevenlabs/client";

export type CaptionInput = {
  width: number;
  height: number;
  /** Video süresi (sn). */
  duration: number;
  title?: string;
  endText?: string;
  /** Seslendirmenin kelime zamanları (sese göre, gecikme hariç). */
  words?: SpokenWord[];
  /** Sesin videoda başladığı an (sn), örn. 0.3. */
  voiceOffset?: number;
};

/** Türkçe karakterleri (ç ğ ı ö ş ü) destekleyen kalın yazı tipi. ARIA_CAPTION_FONT ile değiştirilebilir. */
export function captionFont(): string {
  return process.env.ARIA_CAPTION_FONT?.trim() || "Montserrat Black";
}

const WORDS_PER_LINE = 3;

function ts(seconds: number): string {
  const t = Math.max(0, seconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const cs = Math.floor((t - Math.floor(t)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

/** ASS kontrol karakterlerini temizler; satır sonlarını \N yapar. */
function escapeText(text: string): string {
  return text
    .replace(/[{}\\]/g, "")
    .replace(/\r?\n|\\n/g, "\\N")
    .trim();
}

export function hasCaptions(input: CaptionInput): boolean {
  return Boolean(input.title?.trim() || input.endText?.trim() || (input.words && input.words.length > 0));
}

export function buildAss(input: CaptionInput): string {
  const { width, height, duration } = input;
  const font = captionFont();
  // Dikeyde (9:16) yazılar Instagram Reels güvenli alanında durur:
  //  - üst ~%13 kullanıcı adı/ses bilgisi; profil ızgarası da ortadaki 3:4'ü gösterir (üst/alt %12,5 kesilir) → başlık %16'da
  //  - alt ~%25 açıklama metni ve düğmeler → konuşma altyazısı alttan %30'da
  //  - sağda beğeni/yorum/paylaş sütunu → iki yandan %12 boşluk (yazı ortada kalır, düğmelerin altına girmez)
  const portrait = height > width;
  const scale = Math.min(width, height) / 720;
  const fs = (n: number) => Math.round(n * scale);
  const captionMarginV = portrait ? Math.round(height * 0.3) : fs(46);
  const titleMarginV = portrait ? Math.round(height * 0.16) : fs(70);
  const sideMargin = portrait ? Math.round(width * 0.12) : 50;
  const sizes = portrait ? { caption: 50, title: 64, end: 46 } : { caption: 52, title: 76, end: 56 };
  const offset = input.voiceOffset ?? 0;

  // Renkler &HAABBGGRR. Altyazıda söylenen kelime sarı (Primary), henüz söylenmeyen beyaz (Secondary).
  const styles = [
    `Style: Caption,${font},${fs(sizes.caption)},&H0000E5FF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,${fs(4)},${fs(2)},2,${sideMargin},${sideMargin},${captionMarginV},1`,
    `Style: Title,${font},${fs(sizes.title)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,1,0,1,${fs(5)},${fs(3)},8,${sideMargin},${sideMargin},${titleMarginV},1`,
    `Style: End,${font},${fs(sizes.end)},&H00FFFFFF,&H00FFFFFF,&H96000000,&H96000000,-1,0,0,0,100,100,0,0,3,${fs(18)},0,5,${sideMargin},${sideMargin},0,1`,
  ];

  const events: string[] = [];
  const title = input.title?.trim();
  if (title) {
    const end = Math.min(2.8, duration);
    events.push(`Dialogue: 1,${ts(0.1)},${ts(end)},Title,,0,0,0,,{\\fad(250,350)}${escapeText(title)}`);
  }

  const endText = input.endText?.trim();
  const endStart = Math.max(0, duration - 3);
  if (endText && duration > 4) {
    events.push(`Dialogue: 2,${ts(endStart)},${ts(duration)},End,,0,0,0,,{\\fad(300,0)}${escapeText(endText)}`);
  }

  const words = (input.words ?? []).filter((w) => w.text.trim());
  for (let i = 0; i < words.length; i += WORDS_PER_LINE) {
    const chunk = words.slice(i, i + WORDS_PER_LINE);
    const next = words[i + WORDS_PER_LINE];
    const start = chunk[0].start + offset;
    if (start >= duration) break;
    const lineEnd = Math.min(duration, next ? next.start + offset : chunk[chunk.length - 1].end + offset + 0.5);
    // Kapanış yazısı çıkınca altyazı kalabalık etmesin.
    const end = endText && duration > 4 ? Math.min(lineEnd, endStart) : lineEnd;
    if (end - start < 0.15) continue;

    const parts = chunk.map((w, j) => {
      const nextStart = chunk[j + 1]?.start ?? w.end;
      const cs = Math.max(1, Math.round((nextStart - w.start) * 100));
      return `{\\k${cs}}${escapeText(w.text)}`;
    });
    events.push(`Dialogue: 0,${ts(start)},${ts(end)},Caption,,0,0,0,,${parts.join(" ")}`);
  }

  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    ...styles,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...events,
    "",
  ].join("\n");
}
