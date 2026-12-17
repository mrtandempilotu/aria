"use client";

import { useEffect, useRef, useState } from "react";
import { Clapperboard, ImagePlus, Paperclip, PencilLine, SendHorizonal, X } from "lucide-react";
import { brand } from "@/config/site";
import type { ChatMessage, LocalUpload } from "@/lib/studio/types";
import { cn } from "@/lib/utils";

const quickActions = [
  { label: "Başka bir video oluştur", icon: Clapperboard },
  { label: "Daha fazla görsel oluştur", icon: ImagePlus },
  { label: "Bir gönderiyi düzenle", icon: PencilLine },
];

export function ChatPanel({
  messages,
  uploads,
  typing,
  onSend,
  onAddFiles,
  onRemoveUpload,
}: {
  messages: ChatMessage[];
  uploads: LocalUpload[];
  typing: boolean;
  onSend: (text: string) => void;
  onAddFiles: (files: FileList) => void;
  onRemoveUpload: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const submit = (value: string) => {
    const v = value.trim();
    if (!v) return;
    onSend(v);
    setText("");
  };

  return (
    <aside className="flex h-full min-h-0 flex-col bg-[#f3efe9]">
      <div className="flex items-center gap-3 border-b border-black/5 px-5 py-3">
        <span className="h-10 w-10 shrink-0 rounded-full" style={{ backgroundImage: "var(--brand-gradient)" }} />
        <div className="flex-1">
          <p className="text-[16px] font-semibold leading-tight">{brand.name} ile Konuşun</p>
          <p className="text-[12px] text-black/50">Çevrim içi</p>
        </div>
        {uploads.length > 0 && (
          <span className="flex items-center gap-1.5 rounded-full bg-[#1f2c34] px-3 py-1 text-xs font-semibold text-white">
            <ImagePlus className="h-3.5 w-3.5" /> {uploads.length}
          </span>
        )}
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[14.5px] leading-relaxed",
              m.role === "assistant" ? "rounded-bl-sm bg-[#1f2c34] text-white" : "ml-auto rounded-br-sm bg-white text-black shadow-sm",
            )}
          >
            {m.content}
            <span className={cn("mt-1 block text-right text-[10px]", m.role === "assistant" ? "text-white/50" : "text-black/40")}>{m.time}</span>
          </div>
        ))}
        {typing && (
          <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-sm bg-[#1f2c34] py-3" aria-label="Yazıyor">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-black/5 px-4 pt-3">
        {quickActions.map(({ label, icon: Icon }) => (
          <button key={label} type="button" onClick={() => submit(label)} className="flex items-center gap-2 rounded-xl border border-black/10 bg-white/60 px-3 py-1.5 text-[13px] font-medium transition hover:bg-white">
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {uploads.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pt-3">
          {uploads.map((u) => (
            <div key={u.id} className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme (blob URL) */}
              <img src={u.url} alt={u.name} className="h-full w-full object-cover" />
              <button type="button" aria-label={`${u.name} kaldır`} onClick={() => onRemoveUpload(u.id)} className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); submit(text); }} className="flex items-center gap-2 px-4 py-3">
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files?.length) onAddFiles(e.target.files); e.target.value = ""; }} />
        <button type="button" aria-label="Fotoğraf ekle" onClick={() => fileRef.current?.click()} className="rounded-full p-2 text-black/60 transition hover:bg-black/5">
          <Paperclip className="h-5 w-5" />
        </button>
        <label htmlFor="chat-input" className="sr-only">Mesajınız</label>
        <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Mesajınızı yazın..." className="h-11 flex-1 rounded-full bg-white px-4 text-[15px] outline-none ring-[#7c5cff]/40 focus:ring-2" />
        <button type="submit" aria-label="Gönder" disabled={!text.trim()} className="btn-brand flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40">
          <SendHorizonal className="h-5 w-5" />
        </button>
      </form>
    </aside>
  );
}
