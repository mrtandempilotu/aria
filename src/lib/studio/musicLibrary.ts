// Arka plan müziği kütüphanesi: assets/music/<tür>/*.mp3 (Suno Premier ile ürettiğimiz, ticari kullanımlı parçalar).
// Yalnızca sunucu tarafında kullanın.

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { MUSIC_MOODS, type MusicMood } from "@/lib/studio/videoPlan";

function musicRoot(): string {
  const cwd = process.cwd();
  for (const root of [cwd, path.join(cwd, "site")]) {
    const dir = path.join(root, "assets", "music");
    if (existsSync(dir)) return dir;
  }
  return path.join(cwd, "assets", "music");
}

function tracksFor(mood: MusicMood): string[] {
  const dir = path.join(musicRoot(), mood);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.(mp3|wav|m4a)$/i.test(f))
    .map((f) => path.join(dir, f));
}

/** Kütüphanede parçası olan türler (planlayıcıya bilgi / yönetim ekranı için). */
export function availableMoods(): MusicMood[] {
  return MUSIC_MOODS.filter((m) => tracksFor(m).length > 0);
}

/**
 * İstenen türden rastgele bir parça. O türde parça yoksa null (müziksiz devam):
 * spa videosuna enerjik müzik koymaktansa müziksiz olsun.
 */
export function pickMusicTrack(mood: MusicMood): string | null {
  const pool = tracksFor(mood);
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
