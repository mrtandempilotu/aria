import { createReadStream, existsSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { readJob, signedVideoUrl } from "@/lib/studio/jobStore";
import { mixVideoFilePath } from "@/lib/studio/videoStitcher";
import { authConfigured } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";

/**
 * Bitmiş videoyu sunar. İzlemek için üretim kilidi gerekmez, sadece giriş (kendi videosu).
 * - Supabase'deki video → kısa süreli imzalı bağlantıya yönlendirir.
 * - Yereldeki video → dosyayı (Range desteğiyle) akıtır.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let userId: string | null = null;
  if (authConfigured()) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Devam etmek için giriş yapın." }, { status: 401 });
    userId = user.id;
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Giriş sistemi yapılandırılmadı." }, { status: 503 });
  }

  const { id } = await params;
  if (!/^[\w-]{8,64}$/.test(id)) return NextResponse.json({ error: "Geçersiz iş numarası." }, { status: 400 });
  const job = await readJob(id);
  if (userId && job?.ownerId !== userId) {
    return NextResponse.json({ error: "Video bulunamadı." }, { status: 404 });
  }

  if (job?.mediaPath) {
    const signed = await signedVideoUrl(job.mediaPath);
    if (!signed) return NextResponse.json({ error: "Video bulunamadı." }, { status: 404 });
    return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  }

  const filePath = mixVideoFilePath(id);
  if (!existsSync(filePath)) return NextResponse.json({ error: "Video bulunamadı." }, { status: 404 });

  const { size } = statSync(filePath);
  const range = request.headers.get("range");
  const baseHeaders = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Content-Disposition": `inline; filename="${id}.mp4"`,
  };

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream;
    return new NextResponse(stream, {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream;
  return new NextResponse(stream, {
    status: 200,
    headers: { ...baseHeaders, "Content-Length": String(size) },
  });
}
