import Image from "next/image";
import { ArrowUp, Camera, Mic, Phone, Plus, Video } from "lucide-react";
import { brand, chatMessages } from "@/config/site";
import { cn } from "@/lib/utils";

// "İstanbul'da yemek turları" örneği — Unsplash lisanslı stok fotoğraflar (public/images/food-tour).
const thumbs = [
  { src: "/images/food-tour/kahvalti.jpg", bg: "linear-gradient(135deg,#d9b38c,#8a5a3b)" },
  { src: "/images/food-tour/kebap.jpg", bg: "linear-gradient(135deg,#a8c686,#557a3a)" },
  { src: "/images/food-tour/baklava.jpg", bg: "linear-gradient(135deg,#e6a57e,#7a3e2b)" },
];

export function PromptVisual() {
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-2xl bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,0.15)]">
      <p className="h-28 text-[15px] text-black">İstanbul&apos;da yemek turları</p>
      <div className="flex items-center gap-2">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-[#e1306c]/50">
          <Plus className="h-4 w-4 text-[#e1306c]" />
        </span>
        {thumbs.map((t) => (
          <span key={t.src} className="relative h-11 w-11 overflow-hidden rounded-lg" style={{ background: t.bg }}>
            <Image src={t.src} alt="" fill sizes="44px" className="object-cover" />
          </span>
        ))}
        <span className="btn-brand ml-auto flex h-11 w-11 items-center justify-center rounded-xl">
          <ArrowUp className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

const reels = [
  { src: "/images/food-tour/kahvalti.jpg", bg: "linear-gradient(170deg,#f4c9a8,#c07a52)" },
  { src: "/images/food-tour/kebap.jpg", bg: "linear-gradient(170deg,#c8d9a0,#6a8f3c)" },
  { src: "/images/food-tour/baklava.jpg", bg: "linear-gradient(170deg,#e8cfa8,#9a6b3a)" },
  { src: "/images/food-tour/bogaz.jpg", bg: "linear-gradient(170deg,#b9d4e6,#5d86a8)" },
  { src: "/images/food-tour/cay.jpg", bg: "linear-gradient(170deg,#f6c3c9,#c0566b)" },
];

export function ScheduleVisual() {
  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex w-full items-end justify-center">
        {reels.map((reel, i) => (
          <div
            key={i}
            className={cn("-ml-6 w-[110px] shrink-0 overflow-hidden rounded-xl bg-white shadow-[0_10px_30px_rgba(0,0,0,0.18)] first:ml-0 sm:w-[140px]", i === reels.length - 1 && "w-[130px] sm:w-[170px]")}
            style={{ zIndex: i }}
          >
            <div className="flex items-center gap-1.5 px-2 py-2">
              <span className="h-4 w-4 rounded-full" style={{ backgroundImage: "var(--brand-gradient)" }} />
              <span className="text-[10px] font-medium">yemek_turlari</span>
            </div>
            <div
              className={cn("relative w-full", i === reels.length - 1 ? "h-[200px] sm:h-[240px]" : "h-[150px] sm:h-[180px]")}
              style={{ background: reel.bg }}
            >
              <Image src={reel.src} alt="" fill sizes="170px" className="object-cover" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10 flex gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877f2] text-2xl font-bold text-white shadow-lg">f</span>
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg" style={{ background: "radial-gradient(circle at 30% 110%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285aeb 90%)" }}>
          <Camera className="h-7 w-7 text-white" />
        </span>
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-white shadow-lg">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.6V9a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5Z" /></svg>
        </span>
      </div>
    </div>
  );
}

export function ChatVisual() {
  return (
    <div className="relative mx-auto h-[520px] w-[270px] rounded-[44px] border-[10px] border-[#d9d3cc] bg-[#0b141a] shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
      <div className="absolute left-1/2 top-2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
      <div className="flex items-center justify-between px-5 pt-3 text-[11px] font-semibold text-white">
        <span>9:41</span>
        <span>●●● ▮</span>
      </div>
      <div className="mt-4 flex items-center gap-2 bg-[#1f2c34] px-3 py-2 text-white">
        <span className="h-8 w-8 rounded-full" style={{ backgroundImage: "var(--brand-gradient)" }} />
        <div className="flex-1">
          <p className="text-[13px] font-semibold leading-tight">{brand.name}</p>
          <p className="text-[10px] text-white/60">çevrim içi</p>
        </div>
        <Video className="h-4 w-4" />
        <Phone className="h-4 w-4" />
      </div>
      <div className="flex flex-col gap-2 px-3 pt-4">
        <span className="mx-auto rounded-md bg-[#1f2c34] px-2 py-0.5 text-[10px] text-white/70">BUGÜN</span>
        {chatMessages.map((m, i) => (
          <div key={i} className={cn("max-w-[80%] rounded-lg px-2.5 py-1.5 text-[12px] leading-snug text-white", m.me ? "self-end bg-[#005c4b]" : "self-start bg-[#1f2c34]")}>
            {m.text}
            <span className="ml-2 align-bottom text-[9px] text-white/50">{m.time}</span>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-3 bottom-4 flex items-center gap-2">
        <Plus className="h-5 w-5 text-white/70" />
        <span className="h-8 flex-1 rounded-full bg-[#1f2c34]" />
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00a884]">
          <Mic className="h-4 w-4 text-white" />
        </span>
      </div>
    </div>
  );
}
