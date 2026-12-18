import "server-only";
import { readFile, rm } from "node:fs/promises";
import { createAdminClient } from "@/lib/supabase/admin";
import { readMixJob, saveMixJob, type MixJob } from "./videoStitcher";

/**
 * Video işlerinin kaydı.
 * - Giriş yapmış kullanıcının işi → Supabase `posts` satırı (+ bitmiş video Storage `posts` kovasında).
 * - Giriş sistemi kapalı yerel geliştirme → eskisi gibi output/jobs/*.json.
 */

const BUCKET = "posts";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type JobMeta = { business: string; title: string; caption: string; hashtags: string[] };
export type StoredJob = MixJob & { mediaPath?: string | null };

type PostRow = {
  id: string;
  owner_id: string;
  status: string;
  media_path: string | null;
  job: Partial<MixJob>;
  credits_charged: number;
  refunded: boolean;
  created_at: string;
};

function postStatus(status: MixJob["status"]): "generating" | "ready" | "failed" {
  if (status === "completed") return "ready";
  if (status === "failed" || status === "nsfw" || status === "canceled") return "failed";
  return "generating";
}

function fromRow(row: PostRow): StoredJob {
  return {
    ...(row.job as MixJob),
    jobId: row.id,
    ownerId: row.owner_id,
    creditsCharged: row.credits_charged,
    refunded: row.refunded,
    createdAt: row.created_at,
    mediaPath: row.media_path,
  };
}

/** İç ayrıntılar (job sütunu): sahiplik ve kredi kendi sütunlarında tutulur. */
function jobColumn(job: MixJob): Partial<MixJob> {
  const { requestIds, status, voiceover, musicMood, titleText, endText } = job;
  return { requestIds, status, voiceover, musicMood, titleText, endText };
}

function db() {
  return createAdminClient();
}

/** Kullanıcının işletme kaydı: aynı anlatım varsa onu kullanır, yoksa açar. */
async function ensureBusiness(ownerId: string, brief: string): Promise<string> {
  const client = db()!;
  const text = brief.slice(0, 4000);
  const { data: existing } = await client
    .from("businesses")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("brief", text)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing) return existing.id as string;
  const { data, error } = await client.from("businesses").insert({ owner_id: ownerId, brief: text }).select("id").single();
  if (error) throw new Error(`İşletme kaydedilemedi: ${error.message}`);
  return data.id as string;
}

export function usesDatabase(job: Pick<MixJob, "ownerId">): boolean {
  return Boolean(job.ownerId && db());
}

/** Yeni iş. Veritabanı modunda jobId bir UUID olmalı (posts.id). */
export async function createJob(job: MixJob, meta: JobMeta): Promise<void> {
  if (!usesDatabase(job)) return saveMixJob(job);
  const client = db()!;
  const businessId = await ensureBusiness(job.ownerId!, meta.business);
  const { error } = await client.from("posts").insert({
    id: job.jobId,
    owner_id: job.ownerId,
    business_id: businessId,
    kind: "video",
    status: postStatus(job.status),
    title: meta.title,
    caption: meta.caption,
    hashtags: meta.hashtags,
    job: jobColumn(job),
    credits_charged: job.creditsCharged ?? 0,
  });
  if (error) throw new Error(`Video kaydı oluşturulamadı: ${error.message}`);
}

export async function readJob(jobId: string): Promise<StoredJob | null> {
  const client = db();
  if (client && UUID.test(jobId)) {
    const { data, error } = await client
      .from("posts")
      .select("id, owner_id, status, media_path, job, credits_charged, refunded, created_at")
      .eq("id", jobId)
      .maybeSingle();
    if (error) throw new Error(`Video kaydı okunamadı: ${error.message}`);
    if (data) return fromRow(data as PostRow);
  }
  return readMixJob(jobId);
}

export async function updateJob(job: StoredJob): Promise<void> {
  if (!usesDatabase(job)) {
    const { mediaPath: _ignored, ...plain } = job;
    void _ignored;
    return saveMixJob(plain);
  }
  const { error } = await db()!
    .from("posts")
    .update({
      status: postStatus(job.status),
      job: jobColumn(job),
      refunded: job.refunded ?? false,
      media_path: job.mediaPath ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", job.jobId);
  if (error) throw new Error(`Video kaydı güncellenemedi: ${error.message}`);
}

/** Bitmiş MP4'ü Storage'a yükler (posts/<owner>/<id>.mp4), yerel kopyayı siler. Yolu döner. */
export async function uploadFinishedVideo(job: MixJob, localPath: string): Promise<string> {
  const objectPath = `${job.ownerId}/${job.jobId}.mp4`;
  const bytes = await readFile(localPath);
  const { error } = await db()!.storage.from(BUCKET).upload(objectPath, bytes, {
    contentType: "video/mp4",
    upsert: true,
  });
  if (error) throw new Error(`Video depoya yüklenemedi: ${error.message}`);
  await rm(localPath, { force: true }).catch(() => undefined);
  return objectPath;
}

/** Gizli kovadaki videoya kısa süreli (1 saat) izleme bağlantısı. */
export async function signedVideoUrl(objectPath: string): Promise<string | null> {
  const { data } = await db()!.storage.from(BUCKET).createSignedUrl(objectPath, 3600);
  return data?.signedUrl ?? null;
}

/**
 * İadeyi tek sefere kilitler: aynı anda gelen iki durum sorgusu iki kez iade edemez.
 * true dönerse iadeyi bu çağıran yapmalı.
 */
export async function claimRefund(job: StoredJob): Promise<boolean> {
  if (!job.ownerId || !job.creditsCharged || job.refunded) return false;
  if (!usesDatabase(job)) return true;
  const { data, error } = await db()!
    .from("posts")
    .update({ refunded: true, updated_at: new Date().toISOString() })
    .eq("id", job.jobId)
    .eq("refunded", false)
    .select("id");
  if (error) throw new Error(`İade işaretlenemedi: ${error.message}`);
  return (data?.length ?? 0) > 0;
}
