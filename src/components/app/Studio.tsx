"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/sites/landing/Logo";
import {
  BRIEF_STORAGE_KEY,
  TERMINAL_STATUSES,
  askBusiness,
  askPhoto,
  hasPendingUploads,
  nowTime,
  startVideo,
  takePendingUploads,
  uid,
  videoStatus,
  welcomeMessage,
} from "@/lib/studio/assistant";
import { PHOTO_MAX_COUNT, type ChatMessage, type LocalUpload, type StudioPost } from "@/lib/studio/types";
import { ChatPanel } from "./ChatPanel";
import { ContentPanel } from "./ContentPanel";

const assistantMsg = (content: string): ChatMessage => ({ id: uid(), role: "assistant", content, time: nowTime() });
const userMsg = (content: string): ChatMessage => ({ id: uid(), role: "user", content, time: nowTime() });

const POLL_MS = 5000;
const isDev = process.env.NODE_ENV !== "production";

export type StudioAccount = { email: string | null; credits: number };

export function Studio({ account, initialPosts }: { account?: StudioAccount | null; initialPosts?: StudioPost[] }) {
  const [credits, setCredits] = useState<number | null>(account?.credits ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>([assistantMsg(welcomeMessage)]);
  const [uploads, setUploads] = useState<LocalUpload[]>([]);
  // Daha önce üretilmiş videolar (Supabase'den) sağ panelde görünür.
  const [posts, setPosts] = useState<StudioPost[]>(() => initialPosts ?? []);
  const [typing, setTyping] = useState(false);
  // Telefonda iki panel yan yana sığmaz: sohbet ile videolar arasında sekme.
  const [mobileTab, setMobileTab] = useState<"chat" | "posts">("chat");
  const [unseenReady, setUnseenReady] = useState(false);

  // Olay işleyicilerinde güncel değerleri okumak için.
  const uploadsRef = useRef(uploads);
  const businessRef = useRef("");
  const busyRef = useRef(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    uploadsRef.current = uploads;
  }, [uploads]);

  const say = useCallback((text: string) => setMessages((m) => [...m, assistantMsg(text)]), []);
  const updatePost = useCallback(
    (id: string, patch: Partial<StudioPost>) => setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    [],
  );

  const poll = useCallback(
    (postId: string, requestId: string) => {
      const tick = async () => {
        timers.current.delete(timer);
        try {
          const s = await videoStatus(requestId);
          if (!TERMINAL_STATUSES.includes(s.status)) {
            timer = setTimeout(tick, POLL_MS);
            timers.current.add(timer);
            return;
          }
          if (s.status === "completed" && s.videoUrl) {
            updatePost(postId, { status: "ready", videoUrl: s.videoUrl });
            setUnseenReady(true);
            say("Videonuz hazır! 🎉 \"Videolarım\" bölümünden izleyebilir, paylaşım metnini kopyalayabilirsiniz. Beğenmediğiniz bir yer olursa yazın, yeniden hazırlayayım.");
          } else {
            updatePost(postId, { status: "failed" });
            say(
              s.status === "nsfw"
                ? "Bu fotoğraf içerik kurallarına takıldı, video üretilemedi (krediniz iade edildi). Başka bir fotoğraf dener misiniz?"
                : "Video üretilemedi (krediniz iade edildi). Tekrar denemek için bana yazmanız yeterli.",
            );
          }
          busyRef.current = false;
        } catch {
          timer = setTimeout(tick, POLL_MS * 2);
          timers.current.add(timer);
        }
      };
      let timer = setTimeout(tick, POLL_MS);
      timers.current.add(timer);
    },
    [say, updatePost],
  );

  // Sayfa yenilendiğinde hâlâ hazırlanan videoların takibine devam et.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    for (const p of initialPosts ?? []) {
      if (p.status === "generating" && p.requestId) poll(p.id, p.requestId);
    }
  }, [initialPosts, poll]);

  const generate = useCallback(
    async (request: string) => {
      const photos = uploadsRef.current.slice(0, PHOTO_MAX_COUNT);
      if (photos.length === 0) return say(askPhoto);
      if (busyRef.current) return say("Bir video hâlâ hazırlanıyor; o bitince yenisine başlayalım. ⏳");
      busyRef.current = true;

      const postId = uid();
      setPosts((prev) => [
        { id: postId, kind: "video", status: "generating", title: "Reels videosu", caption: "", imageUrl: photos[0].url },
        ...prev,
      ]);
      say(
        photos.length === 1
          ? `"${photos[0].name}" fotoğrafına bakıyorum ve sahneyi planlıyorum… 🎬`
          : `${photos.length} fotoğrafa bakıyorum ve her biri için sahneleri planlıyorum… 🎬`,
      );
      setTyping(true);

      try {
        const job = await startVideo(
          photos.map((p) => p.file),
          businessRef.current,
          request,
        );
        const { plan } = job;
        if (typeof job.balance === "number") setCredits(job.balance);
        updatePost(postId, {
          requestId: job.requestId,
          title: plan.hook.length > 40 ? "Reels videosu" : plan.hook,
          caption: `${plan.caption}\n\n${plan.callToAction}`,
          hashtags: plan.hashtags,
        });
        const progressText =
          job.clipCount > 1
            ? `Planım hazır, ${job.clipCount} klibi çekip tek videoda birleştiriyorum (birkaç dakika sürer)`
            : "Planım hazır, videoyu çekiyorum (yaklaşık 2 dakika sürer)";
        say(
          `${progressText}:\n\n🎬 ${plan.scene}\n\n✍️ Paylaşım metni:\n${plan.caption}\n${plan.callToAction}\n${plan.hashtags.join(" ")}${plan.voiceover ? `\n\n🎙️ Dış ses:\n${plan.voiceover}` : ""}` +
            (isDev ? `\n\n(geliştirici: ${job.model}, ${job.clipCount} klip, $${job.usd.toFixed(3)})` : ""),
        );
        poll(postId, job.requestId);
      } catch (error) {
        busyRef.current = false;
        updatePost(postId, { status: "failed" });
        say(`Üzgünüm, bir sorun çıktı: ${error instanceof Error ? error.message : "bilinmeyen hata"}`);
      } finally {
        setTyping(false);
      }
    },
    [poll, say, updatePost],
  );

  const send = useCallback(
    (text: string) => {
      setMessages((m) => [...m, userMsg(text)]);
      if (!businessRef.current) {
        businessRef.current = text;
        if (uploadsRef.current.length === 0) return say(askPhoto);
        return void generate("");
      }
      if (uploadsRef.current.length === 0) return say(askPhoto);
      void generate(text);
    },
    [generate, say],
  );

  // Ana sayfadaki brief kutusundan gelen metin ve fotoğrafları stüdyoya aktar.
  // Zamanlayıcı içinde çalışır; geliştirme modundaki çift effect çalışmasında veriler kaybolmaz.
  useEffect(() => {
    const brief = sessionStorage.getItem(BRIEF_STORAGE_KEY);
    if (!brief && !hasPendingUploads()) return;
    const timer = setTimeout(() => {
      const files = takePendingUploads();
      if (files.length > 0) {
        const next = files.map((f) => ({ id: uid(), url: URL.createObjectURL(f), name: f.name, file: f }));
        uploadsRef.current = [...uploadsRef.current, ...next];
        setUploads((u) => [...u, ...next]);
      }
      if (brief) {
        sessionStorage.removeItem(BRIEF_STORAGE_KEY);
        send(brief);
      } else if (files.length > 0 && !businessRef.current) {
        say(askBusiness);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [say, send]);

  // Sayfadan çıkarken zamanlayıcıları durdur, önizlemeleri serbest bırak.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      uploadsRef.current.forEach((u) => URL.revokeObjectURL(u.url));
    };
  }, []);

  const addFiles = (files: FileList) => {
    const next = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((f) => ({ id: uid(), url: URL.createObjectURL(f), name: f.name, file: f }));
    if (next.length === 0) return;
    setUploads((u) => [...u, ...next]);
    if (!businessRef.current) say(askBusiness);
  };

  const removeUpload = (id: string) =>
    setUploads((u) => {
      const target = u.find((x) => x.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return u.filter((x) => x.id !== id);
    });

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-black/5 bg-white/70 px-5 backdrop-blur">
        <div className="flex items-center gap-3">
          <Logo />
          {isDev && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">Canlı · geliştirme</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm sm:gap-4">
          {credits !== null && (
            <span className="rounded-full bg-black/5 px-3 py-1 font-medium tabular-nums" title="Kalan kredi">
              {credits} kredi
            </span>
          )}
          {account?.email && <span className="hidden text-black/55 lg:inline">{account.email}</span>}
          <Link href="/" className="hidden text-black/60 hover:text-black sm:inline">Ana sayfa</Link>
          {account && (
            <form action="/auth/cikis" method="post">
              <button type="submit" className="text-black/60 hover:text-black">Çıkış</button>
            </form>
          )}
        </div>
      </header>
      <nav className="grid shrink-0 grid-cols-2 border-b border-black/5 bg-white text-sm font-medium md:hidden" aria-label="Stüdyo bölümleri">
        {(
          [
            ["chat", "Sohbet"],
            ["posts", `Videolarım${posts.length ? ` (${posts.length})` : ""}`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setMobileTab(tab);
              if (tab === "posts") setUnseenReady(false);
            }}
            aria-current={mobileTab === tab ? "page" : undefined}
            className={`relative py-3 transition ${mobileTab === tab ? "text-black" : "text-black/45"}`}
          >
            {label}
            {tab === "posts" && unseenReady && mobileTab !== "posts" && (
              <span className="absolute top-2.5 ml-1 inline-block size-2 rounded-full bg-emerald-500" aria-label="Yeni video hazır" />
            )}
            {mobileTab === tab && <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-black" />}
          </button>
        ))}
      </nav>
      <div className="grid min-h-0 flex-1 md:grid-cols-[400px_1fr]">
        <div className={`min-h-0 ${mobileTab === "chat" ? "block" : "hidden"} md:block`}>
          <ChatPanel messages={messages} uploads={uploads} typing={typing} onSend={send} onAddFiles={addFiles} onRemoveUpload={removeUpload} />
        </div>
        <div className={`min-h-0 ${mobileTab === "posts" ? "block" : "hidden"} md:block`}>
          <ContentPanel posts={posts} />
        </div>
      </div>
    </div>
  );
}
