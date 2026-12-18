"use client";

import { useState } from "react";
import { CalendarDays, LayoutGrid, Play, X, Zap } from "lucide-react";
import type { StudioPost } from "@/lib/studio/types";
import { cn } from "@/lib/utils";

type Tab = "posts" | "calendar" | "boost";

const tabs: { id: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { id: "posts", label: "Gönderiler", icon: LayoutGrid },
  { id: "calendar", label: "Takvim", icon: CalendarDays },
  { id: "boost", label: "Öne Çıkar", icon: Zap },
];

function PostTile({ post, active, onSelect }: { post: StudioPost; active: boolean; onSelect: () => void }) {
  if (post.status === "generating") {
    return (
      <div
        className="relative aspect-[4/5] overflow-hidden rounded-xl bg-black/[0.06] bg-cover bg-center"
        style={post.imageUrl ? { backgroundImage: `url(${post.imageUrl})` } : undefined}
        aria-label="Hazırlanıyor"
      >
        <span className="absolute inset-0 animate-pulse bg-white/60" />
        <span className="absolute inset-x-0 bottom-3 text-center text-[12px] font-semibold text-black/60">Video hazırlanıyor…</span>
      </div>
    );
  }
  if (post.status === "failed") {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-red-50 p-3 text-center text-[12px] font-medium text-red-700">
        Üretilemedi
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn("group relative aspect-[4/5] overflow-hidden rounded-xl text-left ring-offset-2 transition", active ? "ring-2 ring-[#e1306c]" : "hover:ring-2 hover:ring-black/10")}
      style={post.imageUrl ? { backgroundImage: `url(${post.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundImage: "var(--brand-gradient)" }}
    >
      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute inset-x-3 bottom-3 text-[15px] font-extrabold uppercase leading-tight text-white">{post.title}</span>
      {post.kind === "video" && (
        <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white">
          <Play className="h-4 w-4" />
        </span>
      )}
    </button>
  );
}

/** Seçili gönderinin videosu, metni ve düğmeleri (masaüstünde yan panel, telefonda tam ekran). */
function PostDetail({ post, className, videoClassName, muted = false }: { post: StudioPost; className?: string; videoClassName?: string; muted?: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-3xl bg-white", className)}>
      {post.videoUrl ? (
        <video key={post.videoUrl} src={post.videoUrl} poster={post.imageUrl} controls autoPlay muted={muted} playsInline loop className={cn("mx-auto block aspect-[9/16] max-h-[60vh] w-full bg-black object-contain", videoClassName)} />
      ) : (
        <div className="aspect-[4/5] bg-cover bg-center" style={post.imageUrl ? { backgroundImage: `url(${post.imageUrl})` } : { backgroundImage: "var(--brand-gradient)" }} />
      )}
      <div className="max-h-[40vh] overflow-y-auto p-5">
        <p className="text-[15px] font-semibold">{post.title}</p>
        <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-black/65">{post.caption}</p>
        {post.hashtags && <p className="mt-2 text-[13px] text-[#e1306c]">{post.hashtags.join(" ")}</p>}
        {post.videoUrl && (
          <a href={post.videoUrl} target="_blank" rel="noreferrer" download className="mt-4 block w-full rounded-full border border-black/10 py-2.5 text-center text-sm font-semibold hover:bg-black/[0.03]">
            Videoyu indir
          </a>
        )}
        <button type="button" className="btn-brand mt-4 w-full rounded-full py-2.5 text-sm font-semibold">Paylaşımı Planla</button>
      </div>
    </div>
  );
}

export function ContentPanel({ posts }: { posts: StudioPost[] }) {
  const [tab, setTab] = useState<Tab>("posts");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Telefonda yan panel yok: dokunulan video tam ekran açılır.
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(null);
  const mobileOpen = posts.find((p) => p.id === mobileOpenId && p.status === "ready");
  const ready = posts.filter((p) => p.status === "ready");
  const selected = ready.find((p) => p.id === selectedId) ?? ready[0];
  const slots = Math.max(9, posts.length + (3 - (posts.length % 3)) % 3);

  return (
    <section className="flex h-full min-h-0 flex-col px-4 py-5 sm:px-8">
      <div role="tablist" aria-label="İçerik" className="mx-auto flex rounded-2xl bg-black/[0.04] p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex items-center gap-2 rounded-xl px-5 py-2 text-[15px] transition sm:px-8", tab === id ? "bg-white font-medium shadow-sm" : "text-black/50 hover:text-black")}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "posts" && (
        <div className="mt-6 grid min-h-0 flex-1 gap-6 overflow-y-auto lg:grid-cols-[1fr_340px]">
          <div className="rounded-3xl bg-white/60 p-4 sm:p-6">
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: slots }, (_, i) => {
                const p = posts[i];
                return p ? (
                  <PostTile key={p.id} post={p} active={selected?.id === p.id} onSelect={() => {
                      setSelectedId(p.id);
                      if (!window.matchMedia("(min-width: 1024px)").matches) setMobileOpenId(p.id);
                    }} />
                ) : (
                  <div key={`empty-${i}`} className="aspect-[4/5] rounded-xl bg-black/[0.03]" />
                );
              })}
            </div>
          </div>
          <aside className="hidden lg:block">
            {selected ? (
              <PostDetail post={selected} muted className="sticky top-0 shadow-[0_10px_40px_rgba(0,0,0,0.08)]" />
            ) : (
              <div className="flex h-full min-h-[300px] items-center justify-center rounded-3xl border-2 border-dashed border-black/10 p-8 text-center text-[14px] text-black/45">
                Gönderileriniz hazır olduğunda önizlemesi burada görünecek.
              </div>
            )}
          </aside>
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/80 p-3 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" aria-label={mobileOpen.title}>
          <button type="button" onClick={() => setMobileOpenId(null)} className="ml-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white" aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <PostDetail post={mobileOpen} videoClassName="max-h-[70dvh]" />
          </div>
        </div>
      )}

      {tab !== "posts" && (
        <div className="mt-10 flex flex-1 items-center justify-center rounded-3xl bg-white/60 p-10 text-center text-black/50">
          {tab === "calendar" ? "Takvim — Faz 2'de geliyor: gönderilerinizi tarih ve saate yerleştirin." : "Öne Çıkar — Faz 4'te geliyor: gönderilerinizi reklamla müşterilere ulaştırın."}
        </div>
      )}
    </section>
  );
}
