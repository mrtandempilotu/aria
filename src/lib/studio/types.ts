export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; time: string };

export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_MAX_COUNT = 8;
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoMimeType = (typeof PHOTO_MIME_TYPES)[number];

/** Tarayıcıda seçilen fotoğraf: önizleme adresi + sunucuya gönderilecek dosya. */
export type LocalUpload = { id: string; url: string; name: string; file: File };

export type StudioPost = {
  id: string;
  kind: "image" | "video";
  status: "generating" | "ready" | "failed";
  title: string;
  caption: string;
  hashtags?: string[];
  /** Kaynak fotoğraf (yüklenen dosyanın önizleme adresi) */
  imageUrl?: string;
  /** Hazır videonun adresi (Higgsfield, 7 gün saklanır) */
  videoUrl?: string;
  /** Higgsfield iş numarası */
  requestId?: string;
};
