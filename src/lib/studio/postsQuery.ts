import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { StudioPost } from "./types";

/** Giriş yapmış kullanıcının son videoları (RLS: yalnızca kendi satırları). */
export async function listMyVideos(limit = 30): Promise<StudioPost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id, status, title, caption, hashtags, media_path, created_at")
    .eq("kind", "video")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[posts] liste alınamadı", error.message);
    return [];
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    kind: "video" as const,
    status: row.status === "ready" ? "ready" : row.status === "generating" ? "generating" : "failed",
    title: row.title ?? "Reels videosu",
    caption: row.caption ?? "",
    hashtags: row.hashtags ?? [],
    videoUrl: row.status === "ready" && row.media_path ? `/api/video/${row.id}/file` : undefined,
    requestId: row.id,
  }));
}
