import { execFile } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import ffmpegStatic from "ffmpeg-static";
import { NextResponse } from "next/server";

const run = promisify(execFile);

export const dynamic = "force-dynamic";

/** Sunucuda video birleştirme hazır mı? (Yalnızca evet/hayır döner; yol veya sürüm bilgisi vermez.) */
export async function GET() {
  const bin =
    process.env.FFMPEG_PATH ||
    (existsSync("C:\\ffmpeg\\bin\\ffmpeg.exe") ? "C:\\ffmpeg\\bin\\ffmpeg.exe" : ffmpegStatic && existsSync(ffmpegStatic) ? ffmpegStatic : "ffmpeg");
  let ffmpeg = false;
  let captions = false;
  try {
    const { stdout } = await run(bin, ["-hide_banner", "-filters"], { maxBuffer: 4 * 1024 * 1024 });
    ffmpeg = true;
    captions = /\sass\s/.test(stdout);
  } catch {
    // ffmpeg yok ya da çalışmıyor.
  }
  const fontDir = path.join(process.cwd(), "assets", "fonts");
  const fonts = existsSync(fontDir) && readdirSync(fontDir).some((f) => f.endsWith(".ttf"));
  return NextResponse.json({ ffmpeg, captions, fonts }, { headers: { "Cache-Control": "no-store" } });
}
