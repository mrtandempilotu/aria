import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import ffmpegStatic from "ffmpeg-static";
import type { RequestStatus } from "@/lib/higgsfield/client";
import { synthesizeSpeechWithTimestamps, ttsConfigured, type SpokenWord } from "@/lib/elevenlabs/client";
import { buildAss, hasCaptions } from "@/lib/studio/captions";
import { pickMusicTrack } from "@/lib/studio/musicLibrary";
import type { MusicMood } from "@/lib/studio/videoPlan";

const execFileAsync = promisify(execFile);

export type MixJob = {
  jobId: string;
  requestIds: string[];
  status: RequestStatus;
  createdAt: string;
  /** Arkadan okunacak dış ses metni (varsa ElevenLabs ile seslendirilip eklenir). */
  voiceover?: string;
  /** Arka plan müziği türü (kütüphanede parça yoksa müziksiz devam edilir). */
  musicMood?: MusicMood;
  /** Başta gösterilecek başlık ve sondaki kapanış yazısı. */
  titleText?: string;
  endText?: string;
  /** İşi başlatan kullanıcı (giriş sistemi kapalıyken yok) ve düşülen kredi; başarısızlıkta iade için. */
  ownerId?: string;
  creditsCharged?: number;
  refunded?: boolean;
};

const VALID_JOB_ID = /^[\w-]{8,64}$/;

/** Çıktı biçimi: dikey 9:16 (Instagram Reels / TikTok / Shorts). */
/** Instagram Reels önerilen boyutu (9:16, 1080×1920). */
export const OUTPUT_WIDTH = 1080;
export const OUTPUT_HEIGHT = 1920;
/**
 * Klip bu orandan (genişlik/yükseklik) dar ya da eşitse ekranı doldurur (kenarlar biraz kırpılır, ≤ %30).
 * Daha genişse (yatay/kare) yarısı kesilmesin diye bulanık arka planla ortalanır.
 */
const FILL_MAX_ASPECT = 0.8;
const inFlightStitches = new Map<string, Promise<string>>();

function resolveSiteRoot(): string {
  const cwd = process.cwd();
  if (existsSync(path.join(cwd, "package.json"))) return cwd;
  const nested = path.join(cwd, "site");
  return existsSync(path.join(nested, "package.json")) ? nested : cwd;
}

function jobsDir(): string {
  // Vercel'de yalnızca /tmp yazılabilir (geçici); kalıcı kayıt Supabase'de (jobStore).
  if (process.env.VERCEL) return path.join(os.tmpdir(), "aria-jobs");
  return path.join(resolveSiteRoot(), "output", "jobs");
}

function assertValidJobId(jobId: string): void {
  if (!VALID_JOB_ID.test(jobId)) throw new Error("Geçersiz iş numarası.");
}

function resolveFfmpegBin(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const winDefault = "C:\\ffmpeg\\bin\\ffmpeg.exe";
  if (existsSync(winDefault)) return winDefault;
  // Sunucuda (Vercel) pakete gömülü ffmpeg (ffmpeg-static; libass dahil).
  if (ffmpegStatic && existsSync(ffmpegStatic)) return ffmpegStatic;
  return "ffmpeg";
}

/** ffprobe gerektirmeden ffmpeg'in bilgi çıktısı (stderr). */
async function ffmpegInfo(file: string): Promise<string> {
  try {
    await execFileAsync(resolveFfmpegBin(), ["-hide_banner", "-i", file]);
    return "";
  } catch (error) {
    // Çıktı dosyası verilmediği için ffmpeg hata koduyla çıkar; bilgi stderr'de.
    return String((error as { stderr?: string }).stderr ?? "");
  }
}

/** Videonun görüntü boyutu ("Video: ... 1280x720"); okunamazsa null. */
async function videoSize(file: string): Promise<{ width: number; height: number } | null> {
  const m = (await ffmpegInfo(file)).match(/Video:.*?\b(\d{2,5})x(\d{2,5})\b/);
  return m ? { width: Number(m[1]), height: Number(m[2]) } : null;
}

/** Medya süresi: "Duration:" satırından okunur. */
async function videoDurationSeconds(file: string): Promise<number> {
  const stderr = await ffmpegInfo(file);
  const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const seconds = m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Video süresi okunamadı.");
  return seconds;
}

/** Altyazı fontları (OFL lisanslı Montserrat) — her sunucuda aynı görünüm için pakete gömülü. */
function fontsDir(): string {
  return path.join(resolveSiteRoot(), "assets", "fonts");
}

export function mixVideoFilePath(jobId: string): string {
  assertValidJobId(jobId);
  return path.join(jobsDir(), `${jobId}.mp4`);
}

export async function saveMixJob(job: MixJob): Promise<void> {
  assertValidJobId(job.jobId);
  const dir = jobsDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${job.jobId}.json`), JSON.stringify(job), "utf8");
}

export async function readMixJob(jobId: string): Promise<MixJob | null> {
  if (!VALID_JOB_ID.test(jobId)) return null;
  const filePath = path.join(jobsDir(), `${jobId}.json`);
  if (!existsSync(filePath)) return null;
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as MixJob;
}

/**
 * Bir veya birden fazla Higgsfield klibini indirir, dikey 720x1280 (9:16) biçiminde
 * normalize edip FFmpeg ile tek bir MP4 videosunda birleştirir.
 */
export type FinishOptions = {
  voiceover?: string;
  musicMood?: MusicMood;
  titleText?: string;
  endText?: string;
};

export async function stitchClips(
  jobId: string,
  clipUrls: string[],
  opts: FinishOptions = {},
): Promise<string> {
  assertValidJobId(jobId);
  if (clipUrls.length === 0) throw new Error("Birleştirilecek klip bulunamadı.");

  const outPath = mixVideoFilePath(jobId);
  if (existsSync(outPath)) return outPath;

  const existing = inFlightStitches.get(jobId);
  if (existing) return existing;

  const task = (async () => {
    const dir = jobsDir();
    const workDir = path.join(dir, `${jobId}-tmp`);
    await mkdir(workDir, { recursive: true });

    try {
      const clipPaths = await Promise.all(
        clipUrls.map(async (url, i) => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`Klip ${i + 1} indirilemedi (${res.status}).`);
          const bytes = new Uint8Array(await res.arrayBuffer());
          const file = path.join(workDir, `clip-${i}.mp4`);
          await writeFile(file, bytes);
          return file;
        }),
      );

      const tempOut = path.join(workDir, "merged.mp4");
      const inputArgs = clipPaths.flatMap((file) => ["-i", file]);
      const W = OUTPUT_WIDTH;
      const H = OUTPUT_HEIGHT;
      const sizes = await Promise.all(clipPaths.map((file) => videoSize(file)));
      const scales = clipPaths.map((_, i) => {
        const size = sizes[i];
        // Dik klip: ekranı tamamen doldur (ortadan kırp) — Reels'te tam ekran görünür.
        if (size && size.width / size.height <= FILL_MAX_ASPECT) {
          return (
            `[${i}:v]fps=30,setsar=1,scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,` +
            `crop=${W}:${H},setsar=1,format=yuv420p[v${i}]`
          );
        }
        // Yatay/kare klip: siyah bant yerine aynı görüntünün bulanık hâli arka planı doldurur.
        return (
          `[${i}:v]fps=30,setsar=1,split=2[bg${i}][fg${i}];` +
          `[bg${i}]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=20:2,eq=brightness=-0.08[bgb${i}];` +
          `[fg${i}]scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos[fgs${i}];` +
          `[bgb${i}][fgs${i}]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v${i}]`
        );
      });
      const filterComplex =
        clipPaths.length === 1
          ? `${scales[0].replace("[v0]", "[outv]")}`
          : `${scales.join(";")};${clipPaths.map((_, i) => `[v${i}]`).join("")}concat=n=${clipPaths.length}:v=1:a=0[outv]`;

      await execFileAsync(resolveFfmpegBin(), [
        "-y",
        ...inputArgs,
        "-filter_complex",
        filterComplex,
        "-map",
        "[outv]",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "22",
        "-movflags",
        "+faststart",
        tempOut,
      ]);

      const finalOut = await finishVideo(workDir, tempOut, opts);
      await rename(finalOut, outPath);
      return outPath;
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
      inFlightStitches.delete(jobId);
    }
  })();

  inFlightStitches.set(jobId, task);
  return task;
}

const VOICE_OFFSET = 0.3;
/** Konuşma bittikten sonra videonun nefes alması için bırakılan süre (sn). */
const VOICE_TAIL = 0.7;

/**
 * Son adım (tek ffmpeg geçişi): dış ses + arka plan müziği + yazılar (başlık, kelime kelime altyazı, kapanış).
 * Müzik kısık çalar, dış ses konuşurken daha da kısılır (sidechain ducking), başta açılıp sonda kapanır.
 * Bir parça yoksa ya da başarısızsa elde olanla devam edilir: video zaten ücretli üretildi, iş bozulmasın.
 */
async function finishVideo(workDir: string, videoPath: string, opts: FinishOptions): Promise<string> {
  let voicePath: string | null = null;
  let words: SpokenWord[] = [];
  if (opts.voiceover?.trim() && ttsConfigured()) {
    try {
      const speech = await synthesizeSpeechWithTimestamps(opts.voiceover);
      voicePath = path.join(workDir, "voice.mp3");
      await writeFile(voicePath, speech.audio);
      words = speech.words;
    } catch (error) {
      console.error("[videoStitcher] seslendirme üretilemedi, sessiz devam:", error);
      voicePath = null;
    }
  }
  const musicPath = opts.musicMood ? pickMusicTrack(opts.musicMood) : null;

  try {
    // Not: sonsuz apad + -shortest, videoyla bitmiyor; süreyi sabit veriyoruz.
    const videoDuration = await videoDurationSeconds(videoPath);
    // Dış ses klipten uzunsa konuşma kesilmesin: video son karede durarak sesin sonuna kadar uzar.
    let duration = videoDuration;
    if (voicePath) {
      try {
        const voiceDuration = await videoDurationSeconds(voicePath);
        duration = Math.max(videoDuration, VOICE_OFFSET + voiceDuration + VOICE_TAIL);
      } catch {
        const lastWordEnd = words.at(-1)?.end;
        if (lastWordEnd) duration = Math.max(videoDuration, VOICE_OFFSET + lastWordEnd + VOICE_TAIL);
      }
    }
    const extendBy = duration - videoDuration > 0.05 ? duration - videoDuration : 0;
    const captionInput = {
      width: OUTPUT_WIDTH,
      height: OUTPUT_HEIGHT,
      duration,
      title: opts.titleText,
      endText: opts.endText,
      words,
      voiceOffset: VOICE_OFFSET,
    };
    const withText = hasCaptions(captionInput);
    if (!voicePath && !musicPath && !withText && !extendBy) return videoPath;

    const d = duration.toFixed(3);
    const fadeOutStart = Math.max(0, duration - 1.5).toFixed(3);
    const inputs = ["-i", videoPath];
    const filters: string[] = [];
    let voiceIdx = -1;
    let musicIdx = -1;
    if (voicePath) {
      voiceIdx = inputs.length / 2;
      inputs.push("-i", voicePath);
    }
    if (musicPath) {
      musicIdx = inputs.length / 2;
      // Parça videodan kısaysa başa sarıp devam etsin.
      inputs.push("-stream_loop", "-1", "-i", musicPath);
    }

    // Video zinciri: önce (gerekirse) son kareyi dondurarak uzatma, sonra yazılar.
    const videoChain: string[] = [];
    if (extendBy) videoChain.push(`tpad=stop_mode=clone:stop_duration=${extendBy.toFixed(3)}`);
    if (withText) {
      // ass dosyası çalışma klasöründe; ffmpeg'i oradan çalıştırınca Windows yol kaçışı gerekmez.
      await writeFile(path.join(workDir, "captions.ass"), buildAss(captionInput), "utf8");
      // Fontları çalışma klasörüne kopyala: göreli "fonts" yolu her işletim sisteminde kaçışsız çalışır.
      let fontsArg = "";
      try {
        const fontFiles = (await readdir(fontsDir())).filter((f) => /\.(ttf|otf)$/i.test(f));
        if (fontFiles.length > 0) {
          await mkdir(path.join(workDir, "fonts"), { recursive: true });
          await Promise.all(fontFiles.map((f) => copyFile(path.join(fontsDir(), f), path.join(workDir, "fonts", f))));
          fontsArg = ":fontsdir=fonts";
        }
      } catch {
        // Font klasörü yoksa sistem fontlarıyla devam.
      }
      videoChain.push(`ass=captions.ass${fontsArg}`);
    }
    if (videoChain.length > 0) filters.unshift(`[0:v]${videoChain.join(",")}[vout]`);
    if (voicePath) {
      filters.push(
        `[${voiceIdx}:a]aformat=channel_layouts=stereo,adelay=${VOICE_OFFSET * 1000}:all=1,apad=whole_dur=${d}[voice]`,
      );
    }
    if (musicPath) {
      filters.push(
        `[${musicIdx}:a]aformat=channel_layouts=stereo,atrim=0:${d},asetpts=N/SR/TB,` +
          `afade=t=in:d=0.8,afade=t=out:st=${fadeOutStart}:d=1.5,volume=${voicePath ? "0.35" : "0.8"}[music]`,
      );
    }
    let audioLabel: string | null = null;
    if (voicePath && musicPath) {
      filters.push(
        "[voice]asplit=2[vmix][vkey]",
        "[music][vkey]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[ducked]",
        "[vmix][ducked]amix=inputs=2:duration=first:normalize=0[mix]",
      );
      audioLabel = "[mix]";
    } else if (voicePath) {
      audioLabel = "[voice]";
    } else if (musicPath) {
      audioLabel = "[music]";
    }

    const out = path.join(workDir, "final.mp4");
    const videoArgs = videoChain.length > 0
      ? ["-map", "[vout]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p"]
      : ["-map", "0:v", "-c:v", "copy"];
    const audioArgs = audioLabel ? ["-map", audioLabel, "-c:a", "aac", "-b:a", "160k"] : ["-an"];

    await execFileAsync(
      resolveFfmpegBin(),
      [
        "-y",
        ...inputs,
        ...(filters.length > 0 ? ["-filter_complex", filters.join(";")] : []),
        ...videoArgs,
        ...audioArgs,
        "-t",
        d,
        "-movflags",
        "+faststart",
        out,
      ],
      { cwd: workDir },
    );
    return out;
  } catch (error) {
    console.error("[videoStitcher] ses/müzik/yazı eklenemedi, sade video kullanılıyor:", error);
    return videoPath;
  }
}
