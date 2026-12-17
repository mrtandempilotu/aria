import { createReadStream, existsSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { liveGenerationBlocked } from "@/lib/studio/liveGuard";
import { mixVideoFilePath } from "@/lib/studio/videoStitcher";

/** Birleştirilmiş yerel MP4 Reels dosyasını (Range desteğiyle) sunar. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = liveGenerationBlocked();
  if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

  const { id } = await params;
  if (!/^[\w-]{8,64}$/.test(id)) return NextResponse.json({ error: "Geçersiz iş numarası." }, { status: 400 });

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
