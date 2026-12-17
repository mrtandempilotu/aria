import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type { RequestStatus } from "@/lib/higgsfield/client";

const execFileAsync = promisify(execFile);

export type MixJob = {
  jobId: string;
  requestIds: string[];
  status: RequestStatus;
  createdAt: string;
};

const VALID_JOB_ID = /^[\w-]{8,64}$/;
const inFlightStitches = new Map<string, Promise<string>>();

function resolveSiteRoot(): string {
  const cwd = process.cwd();
  if (existsSync(path.join(cwd, "package.json"))) return cwd;
  const nested = path.join(cwd, "site");
  return existsSync(path.join(nested, "package.json")) ? nested : cwd;
}

function jobsDir(): string {
  return path.join(resolveSiteRoot(), "output", "jobs");
}

function assertValidJobId(jobId: string): void {
  if (!VALID_JOB_ID.test(jobId)) throw new Error("Geçersiz iş numarası.");
}

function resolveFfmpegBin(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const winDefault = "C:\\ffmpeg\\bin\\ffmpeg.exe";
  return existsSync(winDefault) ? winDefault : "ffmpeg";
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
 * Bir veya birden fazla Higgsfield klibini indirir, yatay 1280x720 (16:9) biçiminde
 * normalize edip FFmpeg ile tek bir MP4 videosunda birleştirir.
 */
export async function stitchClips(jobId: string, clipUrls: string[]): Promise<string> {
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
      const scales = clipPaths.map(
        (_, i) =>
          `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p[v${i}]`,
      );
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

      await rename(tempOut, outPath);
      return outPath;
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
      inFlightStitches.delete(jobId);
    }
  })();

  inFlightStitches.set(jobId, task);
  return task;
}
