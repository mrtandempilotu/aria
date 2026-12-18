import { existsSync } from "node:fs";
import { NextResponse } from "next/server";
import { getStatus } from "@/lib/higgsfield/client";
import { liveGenerationBlocked } from "@/lib/studio/liveGuard";
import { mixVideoFilePath, readMixJob, saveMixJob, stitchClips } from "@/lib/studio/videoStitcher";

export const maxDuration = 120;

const TERMINAL = new Set(["completed", "failed", "nsfw", "canceled"]);

/** Video işinin durumu: queued | in_progress | completed | failed | nsfw | canceled. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = liveGenerationBlocked();
  if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

  const { id } = await params;
  if (!/^[\w-]{8,64}$/.test(id)) return NextResponse.json({ error: "Geçersiz iş numarası." }, { status: 400 });

  try {
    const mix = await readMixJob(id);
    if (!mix) {
      const s = await getStatus(id);
      return NextResponse.json({ status: s.status, videoUrl: s.video?.url ?? null });
    }

    if (mix.status === "completed" && existsSync(mixVideoFilePath(id))) {
      return NextResponse.json({ status: "completed", videoUrl: `/api/video/${id}/file` });
    }
    if (mix.status === "failed" || mix.status === "nsfw" || mix.status === "canceled") {
      return NextResponse.json({ status: mix.status, videoUrl: null });
    }

    const statuses = await Promise.all(mix.requestIds.map((reqId) => getStatus(reqId)));
    if (statuses.some((s) => !TERMINAL.has(s.status))) {
      return NextResponse.json({ status: "in_progress", videoUrl: null });
    }

    const clipUrls = statuses
      .filter((s) => s.status === "completed" && s.video?.url)
      .map((s) => s.video!.url);

    if (clipUrls.length === 0) {
      const failStatus = statuses.some((s) => s.status === "nsfw") ? "nsfw" : "failed";
      await saveMixJob({ ...mix, status: failStatus });
      return NextResponse.json({ status: failStatus, videoUrl: null });
    }

    await stitchClips(id, clipUrls, {
      voiceover: mix.voiceover,
      musicMood: mix.musicMood,
      titleText: mix.titleText,
      endText: mix.endText,
    });
    await saveMixJob({ ...mix, status: "completed" });
    return NextResponse.json({ status: "completed", videoUrl: `/api/video/${id}/file` });
  } catch (error) {
    console.error("[api/video/:id]", error);
    return NextResponse.json({ error: "Durum alınamadı." }, { status: 502 });
  }
}
