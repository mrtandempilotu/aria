import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { HIGGSFIELD_MODELS, VIDEO_MODELS, estimateUsd, submit, uploadFile } from "@/lib/higgsfield/client";
import { planVideo, type PhotoInput, type PlanInput } from "@/lib/studio/videoPlan";
import { generationAccess } from "@/lib/studio/access";
import { InsufficientCreditsError, VIDEO_CREDITS_PER_CLIP, refundCredits, spendCredits } from "@/lib/billing/credits";
import { createJob } from "@/lib/studio/jobStore";
import { PHOTO_MAX_BYTES, PHOTO_MAX_COUNT, PHOTO_MIME_TYPES, type PhotoMimeType } from "@/lib/studio/types";

// Claude planı + yükleme + gönderim birkaç saniye ile bir dakika sürebilir.
export const maxDuration = 120;

/** Fotoğraf(lar) + işletme bilgisi → Claude planı → Higgsfield video işleri. */
export async function POST(request: Request) {
  const access = await generationAccess();
  if (!access.ok) return access.response;
  const { userId } = access;

  const form = await request.formData();
  const multi = form.getAll("photos").filter((v): v is File => v instanceof File);
  const single = form.get("photo");
  const photos = multi.length > 0 ? multi : single instanceof File ? [single] : [];
  const business = String(form.get("business") ?? "").trim();
  const userRequest = String(form.get("request") ?? "").trim();

  if (photos.length === 0) return NextResponse.json({ error: "Fotoğraf eksik." }, { status: 400 });
  if (photos.length > PHOTO_MAX_COUNT) {
    return NextResponse.json({ error: `En fazla ${PHOTO_MAX_COUNT} fotoğraf ekleyebilirsiniz.` }, { status: 400 });
  }
  for (const photo of photos) {
    if (!PHOTO_MIME_TYPES.includes(photo.type as PhotoMimeType)) {
      return NextResponse.json({ error: "Fotoğraflar JPG, PNG veya WEBP olmalı." }, { status: 400 });
    }
    if (photo.size > PHOTO_MAX_BYTES) {
      return NextResponse.json({ error: "Her fotoğraf en fazla 10 MB olabilir." }, { status: 400 });
    }
  }
  if (business.length < 5) return NextResponse.json({ error: "Önce işletmenizi birkaç cümleyle anlatın." }, { status: 400 });

  // Para harcayan işlerden ÖNCE kredi düşülür; bir şey ters giderse aşağıda iade edilir.
  const credits = photos.length * VIDEO_CREDITS_PER_CLIP;
  let balance: number | null = null;
  if (userId) {
    try {
      balance = await spendCredits(userId, credits, "video");
    } catch (error) {
      if (error instanceof InsufficientCreditsError) {
        return NextResponse.json(
          { error: `Bu video için ${credits} kredi gerekiyor, bakiyeniz yetersiz.` },
          { status: 402 },
        );
      }
      console.error("[api/video] kredi", error);
      return NextResponse.json({ error: "Kredi kontrolü yapılamadı. Lütfen tekrar deneyin." }, { status: 503 });
    }
  }

  try {
    const byteList = await Promise.all(photos.map(async (p) => new Uint8Array(await p.arrayBuffer())));
    const planPhotos: PhotoInput[] = byteList.map((bytes, i) => ({
      base64: Buffer.from(bytes).toString("base64"),
      mediaType: photos[i].type as PhotoMimeType,
    }));
    const input: PlanInput = {
      business,
      request: userRequest || undefined,
      photos: planPhotos,
    };

    // Plan ve fotoğraf yüklemeleri birbirini beklemez.
    const [plan, imageUrls] = await Promise.all([
      planVideo(input),
      Promise.all(byteList.map((bytes, i) => uploadFile(bytes, photos[i].type))),
    ]);

    const model = VIDEO_MODELS[HIGGSFIELD_MODELS.video];
    const duration: 5 | 10 = 5;
    const bodies = imageUrls.map((imageUrl, i) =>
      model.build({ image_url: imageUrl, prompt: plan.clip_prompts[i] ?? plan.model_prompt, duration }),
    );
    const [estimates, jobs] = await Promise.all([
      Promise.all(bodies.map((body) => estimateUsd(model.id, body))),
      Promise.all(bodies.map((body) => submit(model.id, body, randomUUID()))),
    ]);
    const usd = estimates.reduce((sum, v) => sum + v, 0);

    // Girişli kullanıcıda iş numarası = posts.id (UUID).
    const requestId = userId ? randomUUID() : `mix-${randomUUID()}`;
    const title = plan.hook.length > 40 ? "Reels videosu" : plan.hook;
    await createJob({
      jobId: requestId,
      requestIds: jobs.map((j) => j.request_id),
      status: "in_progress",
      createdAt: new Date().toISOString(),
      voiceover: plan.voiceover,
      musicMood: plan.music_mood,
      titleText: plan.title_text,
      endText: plan.end_text,
      ownerId: userId ?? undefined,
      creditsCharged: userId ? credits : 0,
    }, {
      business,
      title,
      caption: `${plan.caption}\n\n${plan.call_to_action}`,
      hashtags: plan.hashtags,
    });

    // model_prompt / clip_prompts yalnızca sunucuda kalır; müşteriye Türkçe alanlar gider.
    return NextResponse.json({
      requestId,
      clipCount: jobs.length,
      model: model.label,
      usd,
      credits: userId ? credits : 0,
      balance,
      plan: {
        scene: plan.scene,
        hook: plan.hook,
        caption: plan.caption,
        hashtags: plan.hashtags,
        callToAction: plan.call_to_action,
        voiceover: plan.voiceover,
      },
    });
  } catch (error) {
    console.error("[api/video]", error);
    if (userId) await refundCredits(userId, credits, "refund_video_failed");
    const devDetail = process.env.NODE_ENV !== "production" && error instanceof Error ? ` (${error.message})` : "";
    return NextResponse.json(
      { error: `Video hazırlanamadı. Lütfen biraz sonra tekrar deneyin.${devDetail}` },
      { status: 502 },
    );
  }
}
