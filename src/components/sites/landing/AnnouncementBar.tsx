import { announcement } from "@/config/site";

export function AnnouncementBar() {
  return (
    <div className="relative z-0 flex min-h-[58px] items-center justify-center gap-3 px-4 py-2 text-center"
      style={{ background: "linear-gradient(90deg,#7a0fa8 0%,#c300c9 10%,#2a0a26 30%,#1a0614 50%,#2a0a26 70%,#c300c9 90%,#7a0fa8 100%)" }}>
      <p className="text-[15px] font-extrabold tracking-tight text-white sm:text-[22px]">{announcement.text}</p>
      <a href={announcement.href} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-white/90 sm:text-sm">
        {announcement.cta}
      </a>
    </div>
  );
}
