import { existsSync } from "node:fs";
import { NextResponse } from "next/server";
import { getStatus } from "@/lib/higgsfield/client";
import { refundCredits } from "@/lib/billing/credits";
import { generationAccess } from "@/lib/studio/access";
import { claimRefund, readJob, updateJob, uploadFinishedVideo, usesDatabase, type StoredJob } from "@/lib/studio/jobStore";
import { mixVideoFilePath, stitchClips } from "@/lib/studio/videoStitcher";

// Klip indirme + dış ses + ffmpeg birleştirme + Storage yüklemesi (Vercel: en fazla 300 sn).
export const maxDuration = 300;

const TERMINAL = new Set(["completed", "failed", "nsfw", "canceled"]);

/** Hiç klip üretilemediyse kredi bir kez iade edilir. */
async function refundOnce(job: StoredJob): Promise<StoredJob> {
  if (!(await claimRefund(job))) return job;
  await refundCredits(job.ownerId!, job.creditsCharged!, "refund_video_failed");
  return { ...job, refunded: true };
}

/** Video işinin durumu: queued | in_progress | completed | failed | nsfw | canceled. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await generationAccess();
  if (!access.ok) return access.response;

  const { id } = await params;
  if (!/^[\w-]{8,64}$/.test(id)) return NextResponse.json({ error: "Geçersiz iş numarası." }, { status: 400 });
  const fileUrl = `/api/video/${id}/file`;

  try {
    const job = await readJob(id);
    // Başkasının işine bakılamaz.
    if (job?.ownerId && job.ownerId !== access.userId) {
      return NextResponse.json({ error: "Video bulunamadı." }, { status: 404 });
    }
    if (!job) {
      // Giriş sistemi açıkken yalnızca kayıtlı (sahipli) işler sorgulanabilir.
      if (access.userId) return NextResponse.json({ error: "Video bulunamadı." }, { status: 404 });
      const s = await getStatus(id);
      return NextResponse.json({ status: s.status, videoUrl: s.video?.url ?? null });
    }

    if (job.status === "completed" && (job.mediaPath || existsSync(mixVideoFilePath(id)))) {
      return NextResponse.json({ status: "completed", videoUrl: fileUrl });
    }
    if (job.status === "failed" || job.status === "nsfw" || job.status === "canceled") {
      return NextResponse.json({ status: job.status, videoUrl: null });
    }

    const statuses = await Promise.all(job.requestIds.map((reqId) => getStatus(reqId)));
    if (statuses.some((s) => !TERMINAL.has(s.status))) {
      return NextResponse.json({ status: "in_progress", videoUrl: null });
    }

    const clipUrls = statuses.filter((s) => s.status === "completed" && s.video?.url).map((s) => s.video!.url);
    if (clipUrls.length === 0) {
      const failStatus = statuses.some((s) => s.status === "nsfw") ? "nsfw" : "failed";
      await updateJob({ ...(await refundOnce(job)), status: failStatus });
      return NextResponse.json({ status: failStatus, videoUrl: null });
    }

    const localPath = await stitchClips(id, clipUrls, {
      voiceover: job.voiceover,
      musicMood: job.musicMood,
      titleText: job.titleText,
      endText: job.endText,
    });
    const mediaPath = usesDatabase(job) ? await uploadFinishedVideo(job, localPath) : null;
    await updateJob({ ...job, status: "completed", mediaPath });
    return NextResponse.json({ status: "completed", videoUrl: fileUrl });
  } catch (error) {
    console.error("[api/video/:id]", error);
    return NextResponse.json({ error: "Durum alınamadı." }, { status: 502 });
  }
}
